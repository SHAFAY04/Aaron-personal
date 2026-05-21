import {
  Body,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  PropertyDocumentModel,
  PropertyDocumentStatusEnum,
} from './entities/propertyDocuments.entity';
import { Like, Repository } from 'typeorm';
import { MediaModel } from '../media/entities/media.entity';
import { ProcessDocumentUploadDTO } from './dtos/property-document.request';
import { ProcessUploadResponseDTO } from './dtos/property-document.response';
import { MediaService } from '../media/media.service';
import axios, { isAxiosError } from 'axios';
import { AppEnv } from 'src/helpers/env.helper';
import { PropertyModel } from '../property/entities/property.entity';
import {
  MapToDocumentListing,
  MapToGetDocumentResponse,
} from 'src/helpers/mapping.helper';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { extractNormalizedPropertyTypeFromViewPayload } from 'src/helpers/property-type-normalize.helper';
import { computeHasConflictsFromPropertyViewData } from 'src/helpers/property-view-conflicts.helper';
import {
  detectMultiSourceFieldConflicts,
  buildSourceGroupedChainConflicts,
  mergePrimaryChainFromSources,
  toPlainChainEntries,
  hasAnyChainConflict,
  applyNonConflictingValues,
  stripConflictingFieldsFromResponse,
  // normalizeStoredConflicts,
  removeSourceFromFieldConflicts,
  removeSourceFromGroupedChainConflicts,
  normalizeConflictFieldKey,
  TaggedSource,
  TaggedChainSource,
} from 'src/helpers/web-data-conflict.helper';
import { ensurePropertyDetailCoreLayout } from 'src/helpers/property-detail-core-layout.helper';
import {
  getChainEntries,
  setChainEntries,
  wrapCoreWithDatabaseReferences,
  wrapTaggedScalar,
} from 'src/helpers/property-view-reference.helper';
import { getPresignedUrlWithoutExpiry } from 'src/helpers/S3.helper';
import { BullmqService } from '../bullmq/bullmq.service';

@Injectable()
export class PropertyDocumentService {
  private baseUrl: string;
  constructor(
    @InjectRepository(PropertyDocumentModel)
    private readonly _propertyDocumentModelRepository: Repository<PropertyDocumentModel>,
    @InjectRepository(PropertyModel)
    private readonly _propertyRepository: Repository<PropertyModel>,
    @InjectRepository(PropertyViewModel)
    private readonly _propertyViewModelRepository: Repository<PropertyViewModel>,
    @InjectRepository(MediaModel)
    private readonly _mediaModelRepository: Repository<MediaModel>,

    private readonly mediaService: MediaService,
    private readonly _openaiManagerService: OpenaiManagerService,
    private readonly bullMqService:BullmqService
  ) {
    this.baseUrl = AppEnv('BACKEND_AI_BASE_URL', 'http://localhost:8000');
  }

  async processUpload(
    @Body() processDocumentUploadBody: ProcessDocumentUploadDTO,
  ): Promise<ProcessUploadResponseDTO> {
    const { mediaId, propertyId } = processDocumentUploadBody;

    const property = await this._propertyRepository.findOne({
      where: { id: propertyId },
    });
    if (!property) {
      throw new NotFoundException(`Property not found ${propertyId}.`);
    }

    await this.mediaService.uploadFinal(mediaId);

    const existingDocument =
      await this._propertyDocumentModelRepository.findOne({
        where: { mediaId },
      });

    if (existingDocument) {
      return {
        skippedOcr: true,
        propertyDocumentId: existingDocument.id,
        message:
          'A property document already exists for this mediaId; OCR path was not run.',
        mediaId,
      };
    }

    // Save document record first so we get the auto-generated ID for the key
    const newDocument = this._propertyDocumentModelRepository.create({
      mediaId: mediaId,
      propertyId: propertyId,
      status: PropertyDocumentStatusEnum.ready_for_processing,
    });

    try {
      await this._propertyDocumentModelRepository.save(newDocument);
    } catch (error) {
      throw new ConflictException();
    }

    // Generate the document key using media filename + sequential number
    const media = await this.mediaService.getMediaById(mediaId);
    const mediaEntity = await this._mediaModelRepository.findOne({
      where: { id: mediaId },
    });
    if (!mediaEntity) {
      throw new NotFoundException(`Media record not found for id ${mediaId}`);
    }
    const mediaName = media.meta?.name ?? `media-${mediaId}`;
    const baseKey = `Doc-${mediaName}`;
    const existingCount = await this._propertyDocumentModelRepository.count({
      where: { propertyId, key: Like(`${baseKey}-%`) },
    });
    const documentKey = `${baseKey}-${existingCount + 1}`;
    newDocument.key = documentKey;
    newDocument.status = PropertyDocumentStatusEnum.processing;
    await this._propertyDocumentModelRepository.save(newDocument);


    await this.bullMqService.enqueueOcrCall( newDocument.id,propertyId,mediaId)

    
    return {
      message: "the uploaded document is now under OCR processing.",
      skippedOcr: false,
      propertyDocumentId: newDocument.id,
      mediaId,
    };
  }

  async processUploadList(
    items: ProcessDocumentUploadDTO[],
  ): Promise<
    Array<
      | { success: true; data: ProcessUploadResponseDTO }
      | { success: false; mediaId: number; error: string }
    >
  > {
    const results: Array<
      | { success: true; data: ProcessUploadResponseDTO }
      | { success: false; mediaId: number; error: string }
    > = [];
    for (const item of items) {
      try {
        const result = await this.processUpload(item);
        results.push({ success: true, data: result });
      } catch (error: any) {
        results.push({
          success: false,
          mediaId: item.mediaId,
          error: error?.message ?? 'Unknown error',
        });
      }
    }
    return results;
  }

  async listing(propertyId: number) {
    const [result, count] =
      await this._propertyDocumentModelRepository.findAndCount({
        where: { propertyId },
        relations: { media: true },
      });

    let data = await MapToDocumentListing(result);
    return { data, count };
  }

  async getById(id: number) {
    const propDocument = await this._propertyDocumentModelRepository.findOne({
      where: { id },
      relations: { media: true },
    });
    if (!propDocument) {
      throw new NotFoundException('Property document not found.');
    }
    const data = await MapToGetDocumentResponse(propDocument);
    return data;
  }

  async documentDelete(id: number) {
    const propertyDocument =
      await this._propertyDocumentModelRepository.findOne({
        where: { id },
      });

    if (!propertyDocument) {
      throw new NotFoundException('Document not found to delete!');
    }

    // Remove document's contribution from PropertyView conflicts
    const documentKey = propertyDocument.key;
    if (documentKey) {
      const propertyView = await this._propertyViewModelRepository.findOne({
        where: { propertyId: propertyDocument.propertyId },
      });

      if (propertyView) {
        const viewData = { ...(propertyView.data as any) };
        ensurePropertyDetailCoreLayout(viewData);

        // Remove documentData for this document
        if (viewData.documentData?.[documentKey]) {
          delete viewData.documentData[documentKey];
        }

        // Re-evaluate conflicts: remove this document's tagged values
        if (viewData.conflicts) {
          const existingConflicts = viewData.conflicts;

          const fieldRemoval = removeSourceFromFieldConflicts(
            existingConflicts.fields,
            documentKey,
          );

          for (const { key, value } of fieldRemoval.resolved) {
            const nk = normalizeConflictFieldKey(key);
            if (!nk.startsWith('core.')) continue;
            const rest = nk.slice(5);
            const dotIdx = rest.indexOf('.');
            if (dotIdx === -1) continue;
            const groupKey = rest.slice(0, dotIdx);
            const fieldKey = rest.slice(dotIdx + 1);
            if (!viewData.core[groupKey]) {
              viewData.core[groupKey] = {};
            }
            viewData.core[groupKey][fieldKey] = wrapTaggedScalar(value);
          }

          viewData.conflicts = {
            fields: fieldRemoval.remaining,
            chainOfTitle: removeSourceFromGroupedChainConflicts(
              existingConflicts.chainOfTitle ?? [],
              documentKey,
            ),
          };
        }

        propertyView.data = viewData;
        propertyView.propertyType =
          extractNormalizedPropertyTypeFromViewPayload(
            viewData as Record<string, unknown>,
          ) ?? null;
        propertyView.hasConflicts =
          computeHasConflictsFromPropertyViewData(viewData);
        await this._propertyViewModelRepository.save(propertyView);
      }
    }

    await this.mediaService.markForDeletionById(propertyDocument.mediaId);
    await this._propertyDocumentModelRepository.softDelete({
      id: propertyDocument.id,
    });
  }
}
