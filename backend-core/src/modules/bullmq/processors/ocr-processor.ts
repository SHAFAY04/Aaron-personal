import { Processor, WorkerHost } from "@nestjs/bullmq";
import { HttpStatus, HttpException, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import axios, { isAxiosError } from "axios";
import { Job } from "bullmq";
import { AppEnv } from "src/helpers/env.helper";
import { ensurePropertyDetailCoreLayout } from "src/helpers/property-detail-core-layout.helper";
import { extractNormalizedPropertyTypeFromViewPayload } from "src/helpers/property-type-normalize.helper";
import { computeHasConflictsFromPropertyViewData } from "src/helpers/property-view-conflicts.helper";
import { getChainEntries, setChainEntries, wrapCoreWithDatabaseReferences } from "src/helpers/property-view-reference.helper";
import { getPresignedUrlWithoutExpiry } from "src/helpers/S3.helper";
import { TaggedSource, TaggedChainSource, detectMultiSourceFieldConflicts, applyNonConflictingValues, hasAnyChainConflict, mergePrimaryChainFromSources, toPlainChainEntries, buildSourceGroupedChainConflicts, stripConflictingFieldsFromResponse } from "src/helpers/web-data-conflict.helper";
import { MediaModel } from "src/modules/media/entities/media.entity";
import { MediaService } from "src/modules/media/media.service";
import { OpenaiManagerService } from "src/modules/openai-manager/openai-manager.service";
import { PropertyDocumentModel, PropertyDocumentStatusEnum } from "src/modules/property-document/entities/propertyDocuments.entity";
import { PropertyViewModel } from "src/modules/property/entities/property-view.entity";
import { Repository } from "typeorm";

@Processor('ocr-queue')
export class OcrProcessor extends WorkerHost{

    private baseUrl:string
    constructor(
        @InjectRepository(PropertyViewModel)
        private readonly _propertyViewModelRepository: Repository<PropertyViewModel>,
        @InjectRepository(MediaModel)
      private readonly _mediaModelRepository: Repository<MediaModel>,
      @InjectRepository(PropertyDocumentModel)
          private readonly _propertyDocumentModelRepository: Repository<PropertyDocumentModel>,

        private readonly mediaService: MediaService,
        private readonly _openaiManagerService:OpenaiManagerService
    ) {
        super()
        this.baseUrl = AppEnv('BACKEND_AI_BASE_URL', 'http://localhost:8000');
     }
    
    async process(job: Job, token?: string): Promise<any> {

        const {newDocumentId,propertyId,mediaId}=job.data

        const media = await this.mediaService.getMediaById(mediaId);
    const mediaEntity = await this._mediaModelRepository.findOne({
      where: { id: mediaId },
    }) as MediaModel
      
      //doing the as PropertyDocumentModel because processUpload created a record and then called the ocrProcessor 
      //is the reason we are even here
    const newDocument = await this._propertyDocumentModelRepository.findOne({
      where: { id: newDocumentId },
    }) as PropertyDocumentModel
      
      let documentKey = newDocument.key
      const mediaName = media.meta?.name ?? `media-${mediaId}`
       
        let formattedOcrData: any;
    try {
      const ocrResponse = await axios.post(
        `${this.baseUrl}/document-ocr/perform-ocr`,
        { preSignedUrl: media.url },
        { headers: { 'Content-Type': 'application/json' } },
      );

      // Extract markdown from each page and concatenate into a single string
      const ocrData = ocrResponse.data;
      let rawOcrData: string;
      if (ocrData?.pages && Array.isArray(ocrData.pages)) {
        rawOcrData = ocrData.pages
          .map((page: any) => page.markdown ?? '')
          .filter((md: string) => md.length > 0)
          .join('\n\n---PAGE BREAK---\n\n');
      } else if (typeof ocrData === 'string') {
        rawOcrData = ocrData;
      } else {
        rawOcrData = JSON.stringify(ocrData);
      }

      // Fetch PropertyView before OCR so we can pass property context to the prompt
      const propertyView = await this._propertyViewModelRepository.findOne({
        where: { propertyId },
      });

      const propertyContext = propertyView
        ? (() => {
            const vd: Record<string, any> = { ...propertyView.data };
            ensurePropertyDetailCoreLayout(vd);
            const core = vd.core ?? {};
            return {
              parcelId: core.basicInfo?.parcelId?.value,
              latitude: core.basicInfo?.latitude?.value,
              longitude: core.basicInfo?.longitude?.value,
              address: core.location?.address?.value,
              county: core.location?.county?.value,
            };
          })()
        : undefined;

      formattedOcrData = await this._openaiManagerService.formatScrapedOcrData(
        rawOcrData,
        propertyContext,
      );

      // Extract mapped_data and document_only_data from the LLM envelope
      const mappedData =
        formattedOcrData?.mapped_data ?? formattedOcrData ?? {};
      const documentData = formattedOcrData?.document_only_data ?? {};

      if (propertyView) {
        const documentPresignedLink =
          await getPresignedUrlWithoutExpiry(mediaEntity);
        const documentSourceReference = {
          mediaId,
          link: documentPresignedLink,
          chip: mediaName,
        };

        const viewData = { ...(propertyView.data as any) };
        ensurePropertyDetailCoreLayout(viewData);
        // const existingConflicts = normalizeStoredConflicts(viewData.conflicts);
        const existingConflicts = viewData.conflicts;

        const sources: TaggedSource[] = [
          { tag: 'Database', data: viewData },
          {
            tag: documentKey,
            data: mappedData,
            sourceReference: documentSourceReference,
          },
        ];
        const chainSources: TaggedChainSource[] = [
          {
            tag: 'Database',
            chain: getChainEntries(viewData.core?.chainOfTitle),
          },
          {
            tag: documentKey,
            chain: getChainEntries(mappedData.core?.chainOfTitle),
            sourceReference: documentSourceReference,
          },
        ];

        const fieldConflicts = detectMultiSourceFieldConflicts(
          sources,
          existingConflicts.fields,
        );

        applyNonConflictingValues(viewData, sources, fieldConflicts);
        const chainConflictFound = hasAnyChainConflict(chainSources);
        if (!chainConflictFound) {
          const mergedChain = mergePrimaryChainFromSources(
            toPlainChainEntries(chainSources[0].chain),
            chainSources.slice(1),
          );
          setChainEntries(
            viewData.core as Record<string, unknown>,
            mergedChain,
            documentSourceReference,
          );
        } else {
          setChainEntries(viewData.core as Record<string, unknown>, [], {});
        }

        // Merge existing source blocks with the new document block (only when conflicts exist)
        const existingBlocks = existingConflicts.chainOfTitle ?? [];
        const existingTagsSet = new Set(existingBlocks.map((b) => b.tag));
        const newChainBlocks = chainConflictFound
          ? buildSourceGroupedChainConflicts(chainSources)
          : [];
        const mergedChainConflicts = [
          ...existingBlocks,
          ...newChainBlocks.filter((b) => !existingTagsSet.has(b.tag)),
        ];

        stripConflictingFieldsFromResponse(viewData, fieldConflicts);

        viewData.conflicts = {
          fields: fieldConflicts,
          chainOfTitle: mergedChainConflicts,
        };

        // Merge documentData keyed by document key
        if (!viewData.documentData) {
          viewData.documentData = {};
        }
        if (Object.keys(documentData).length > 0) {
          viewData.documentData[documentKey] = {
            reference: {
              mediaId,
              link: documentPresignedLink,
              chip: mediaName,
            },
            data: documentData,
          };
        }

        wrapCoreWithDatabaseReferences(
          viewData.core as Record<string, unknown>,
        );

        propertyView.data = viewData;
        propertyView.propertyType =
          extractNormalizedPropertyTypeFromViewPayload(
            viewData as Record<string, unknown>,
          ) ?? null;
        propertyView.hasConflicts =
          computeHasConflictsFromPropertyViewData(viewData);
        await this._propertyViewModelRepository.save(propertyView);
      }

      // Update document status and key
      newDocument.status = PropertyDocumentStatusEnum.completed;
      await this._propertyDocumentModelRepository.save(newDocument);
    } catch (error) {
      // Mark document as failed but don't lose the record
      newDocument.status = PropertyDocumentStatusEnum.processing;
      await this._propertyDocumentModelRepository.save(newDocument);

      if (isAxiosError(error)) {
        const status = error.response?.status ?? HttpStatus.BAD_GATEWAY;
        const body = error.response?.data ?? error.message;
        throw new HttpException(body, status);
      }
      throw error;
    }

    }
}
