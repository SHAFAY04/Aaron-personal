import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ensurePropertyDetailCoreLayout } from 'src/helpers/property-detail-core-layout.helper';
import {
  applyNonConflictingValues,
  buildSourceGroupedChainConflicts,
  mergePrimaryChainFromSources,
  toPlainChainEntries,
  hasAnyChainConflict,
  ConflictReference,
  detectMultiSourceFieldConflicts,
  // normalizeStoredConflicts,
  stripConflictingFieldsFromResponse,
  TaggedChainSource,
  TaggedSource,
} from 'src/helpers/web-data-conflict.helper';
import {
  getChainEntries,
  setChainEntries,
  wrapCoreWithDatabaseReferences,
} from 'src/helpers/property-view-reference.helper';
import { computeHasConflictsFromPropertyViewData } from 'src/helpers/property-view-conflicts.helper';
import { extractNormalizedPropertyTypeFromViewPayload } from 'src/helpers/property-type-normalize.helper';
import { WebSearchPropertyContext } from '../openai-manager/openai-manager.dto';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import {
  ExternalInfoModel,
  ExternalInfoStatusEnum,
  SourceTypeEnum,
} from '../property/entities/property-external-info.entity';
import {
  PropertyWebDataMap,
  WebDataBlockDto,
} from '../property/dtos/property-view-tagged.dto';
import { PropertyResearchContext } from '../openai-manager/prompts/web-search-chat.prompt';
import type { FreeFormWebSearchChatResult } from '../openai-manager/openai-manager.service';
import { PropertyMarketContextDocumentService } from '../market-context-document/property-market-context-document.service';
import { formatKnowledgeBaseAskAsMarkdown } from '../copilot/knowledge-base-answer-markdown';
import { isLikelyCasualOnlyWebQuery } from 'src/helpers/casual-web-query.helper';

/** Stable `property_view.data.webData` key from listing URL hostname (e.g. loopnet.com → loopnet). Same key overwrites on re-run or duplicate host. */
function webDataBlockKeyFromSourceUrl(url: string): string {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    const parts = h.split('.').filter(Boolean);
    const seg = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    return (seg || 'web').toLowerCase().replace(/[^a-z0-9]/g, '') || 'web';
  } catch {
    return 'web';
  }
}

function mergeWebSourceBlocksIntoViewWebData(
  viewData: Record<string, any>,
  blocks: PropertyWebDataMap,
): void {
  if (Object.keys(blocks).length === 0) return;
  const existing = viewData.webData;
  const base =
    existing && typeof existing === 'object' && !Array.isArray(existing)
      ? { ...(existing as Record<string, unknown>) }
      : {};
  viewData.webData = { ...base, ...blocks } as PropertyWebDataMap;
}

@Injectable()
export class WebsearchService {
  private readonly logger = new Logger(WebsearchService.name);

  constructor(
    private readonly _openAiManagerService: OpenaiManagerService,
    private readonly _propertyMarketContextDocumentService: PropertyMarketContextDocumentService,
    @InjectRepository(PropertyModel)
    private readonly _propertyRepository: Repository<PropertyModel>,
    @InjectRepository(PropertyViewModel)
    private readonly _propertyViewModelRepository: Repository<PropertyViewModel>,
    @InjectRepository(ExternalInfoModel)
    private readonly _externalInfoModelRepository: Repository<ExternalInfoModel>,
  ) {}

  /**
   * Web Q&A plus optional parallel market-context document RAG (same KB as
   * CopilotKit `lookupMarketContextDocuments`). Casual one-liners skip KB to
   * save latency and cost.
   */
  async webSearchChat(
    query: string,
    conversationContext?: string,
    options?: { includeInternalDocuments?: boolean },
  ): Promise<FreeFormWebSearchChatResult> {
    const includeDocs = options?.includeInternalDocuments !== false;
    const casual = isLikelyCasualOnlyWebQuery(query);
    const runKb = includeDocs && !casual;

    const webPromise = this._openAiManagerService.freeFormWebSearchChat(
      query,
      conversationContext,
    );

    const kbPromise = runKb
      ? this._propertyMarketContextDocumentService
          .answerQuery(query)
          .catch((err: unknown) => {
            this.logger.warn(
              `Parallel knowledge-base ask failed: ${
                err instanceof Error ? err.message : String(err)
              }`,
            );
            return null;
          })
      : Promise.resolve(null);

    const [web, kb] = await Promise.all([webPromise, kbPromise]);

    if (!kb || typeof kb !== 'object') {
      return web;
    }

    const kbMd = formatKnowledgeBaseAskAsMarkdown(kb);
    const noUsefulKb =
      !kbMd ||
      kbMd.includes('_No citations returned') ||
      kbMd.includes('_No document response._') ||
      kbMd.includes('_No answer in knowledge-base response._');

    if (noUsefulKb) {
      return web;
    }

    return {
      ...web,
      answer: `${web.answer}\n\n---\n### From your uploaded documents\n\n${kbMd}`,
    };
  }

  //runs prompt to search property details on 7 different websites and
  //returns updated propertyView with the conflicts populated by new web sources
  async searchPropertyDetailsOnline(propertyId: number) {
    if (!propertyId) {
      throw new BadRequestException('Property id is required');
    }

    const property = await this._propertyRepository.findOne({
      where: { id: propertyId },
    });
    if (!property) {
      throw new NotFoundException(`Property not found ${propertyId}.`);
    }

    const propertyView = await this._propertyViewModelRepository.findOne({
      where: { propertyId },
    });
    if (!propertyView) {
      throw new NotFoundException(
        `Property view not found for propertyId ${propertyId}.`,
      );
    }

    // If web-search data was already fetched and is active, skip re-fetching.
    const existingWebInfo = await this._externalInfoModelRepository.findOne({
      where: {
        propertyId,
        sourceType: SourceTypeEnum.web,
        status: ExternalInfoStatusEnum.active,
      },
    });
    if (existingWebInfo) {
      return propertyView;
    }

    const viewData: Record<string, any> = { ...propertyView.data };
    ensurePropertyDetailCoreLayout(viewData);
    viewData.webSearchStatus = ExternalInfoStatusEnum.fetching;
    propertyView.data = viewData as any;
    propertyView.hasConflicts =
      computeHasConflictsFromPropertyViewData(viewData);
    await this._propertyViewModelRepository.save(propertyView);

    try {
      const core = viewData.core ?? {};

      const propertyAddress: { address: string; county: string; city?: string } =
        {
          address: String(core.location?.address?.value),
          county: String(core.location?.county?.value),
          city: String(core.location?.city?.value),
        };

      const webSearchResponse =
        await this._openAiManagerService.getPropertyDetailsByWebSearch(
          propertyAddress,
        );

      const sourceResults: unknown[] = Array.isArray(
        webSearchResponse?.source_results,
      )
        ? webSearchResponse.source_results
        : [];

      const newWebBlocks: PropertyWebDataMap = {};

      // Capture the original DB chain once before the loop so conflict comparisons
      // always use the authoritative database data, even after setChainEntries
      // clears core.chainOfTitle on the first chain-conflict iteration.
      const originalDatabaseChain = getChainEntries(viewData.core?.chainOfTitle);
      // Once any iteration finds a chain conflict the core chain stays empty for
      // all subsequent iterations — no-conflict sources must not re-populate it.
      let chainConflictEverFound = false;

      for (let i = 0; i < sourceResults.length; i++) {
      const row = sourceResults[i] as Record<string, any>;
      const sourceUrl = row.sourceUrl as string;
      if (!sourceUrl || typeof sourceUrl !== 'string') {
        continue;
      }

      const mappedData = row.mapped_data as Record<string, any>;
      const webDataOnly = row.webData as Record<string, unknown>;

      const webPayload: Record<string, any> = {
        core: mappedData,
        webData: webDataOnly,
      };

      const externalInfo = this._externalInfoModelRepository.create({
        propertyId,
        sourceType: SourceTypeEnum.web,
        status: ExternalInfoStatusEnum.active,
        data: webPayload,
        rawData: row,
        sourceUrl,
      });
      await this._externalInfoModelRepository.save(externalInfo);

      const tagToPutDataWithInPropertyViewWebData =
        webDataBlockKeyFromSourceUrl(sourceUrl);
      const chip = `Web (${tagToPutDataWithInPropertyViewWebData})`;
      const sourceReference: ConflictReference = {
        link: sourceUrl,
        chip,
        mediaId: null,
      };
      const tag = `Web`;

      // const existingConflicts = normalizeStoredConflicts(viewData.conflicts);
      const existingConflicts = viewData.conflicts;

      const sources: TaggedSource[] = [
        { tag: 'Database', data: viewData },
        {
          tag,
          data: webPayload,
          sourceReference,
        },
      ];
      const chainSources: TaggedChainSource[] = [
        {
          tag: 'Database',
          // Always use the pre-loop snapshot so a cleared core.chainOfTitle
          // (written by a previous conflict iteration) does not masquerade as
          // an empty Database chain and suppress conflict detection.
          chain: originalDatabaseChain,
        },
        {
          // Use chip (e.g. "Web (loopnet)") instead of the generic "Web" so
          // each source produces a uniquely-tagged block in conflicts.chainOfTitle
          // and the tag-based dedup does not silently drop source 2, 3, …
          tag: chip,
          chain: getChainEntries(webPayload.core?.chainOfTitle),
          sourceReference,
        },
      ];

      const fieldConflicts = detectMultiSourceFieldConflicts(
        sources,
        existingConflicts.fields,
      );

      applyNonConflictingValues(viewData, sources, fieldConflicts);
      const chainConflictFound = hasAnyChainConflict(chainSources);
      if (chainConflictFound || chainConflictEverFound) {
        // Either this source conflicts, or a previous one already did — keep
        // core.chainOfTitle empty so no partial/conflicted data leaks into the
        // detail view.  The full source blocks live in conflicts.chainOfTitle.
        setChainEntries(viewData.core as Record<string, unknown>, [], {});
        chainConflictEverFound = true;
      } else {
        // No conflict from any source so far — accumulate into core.
        // Use the CURRENT accumulated chain (not originalDatabaseChain) so
        // records added by earlier no-conflict sources are preserved.
        const currentAccumulatedChain = getChainEntries(
          viewData.core?.chainOfTitle,
        );
        const mergedChain = mergePrimaryChainFromSources(
          toPlainChainEntries(currentAccumulatedChain),
          chainSources.slice(1),
        );
        setChainEntries(
          viewData.core as Record<string, unknown>,
          mergedChain,
          sourceReference,
        );
      }

      // Merge existing source blocks with the new one (only when conflicts exist)
      const existingBlocks = existingConflicts.chainOfTitle ?? [];
      const existingTagsSet = new Set(existingBlocks.map((b) => b.tag));
      const newBlocks = chainConflictFound
        ? buildSourceGroupedChainConflicts(chainSources)
        : [];
      const mergedChainConflicts = [
        ...existingBlocks,
        ...newBlocks.filter((b) => !existingTagsSet.has(b.tag)),
      ];

      stripConflictingFieldsFromResponse(viewData, fieldConflicts);

      viewData.conflicts = {
        fields: fieldConflicts,
        chainOfTitle: mergedChainConflicts,
      };

      const block: WebDataBlockDto = {
        reference: {
          link: sourceUrl,
          chip,
        },
        data: (webPayload.webData ?? {}) as Record<string, unknown>,
      };
      newWebBlocks[tagToPutDataWithInPropertyViewWebData] = block;
    }

    //created this method to put the webOnlyData of each website object into propertyview.data.webData
    mergeWebSourceBlocksIntoViewWebData(viewData, newWebBlocks);

    wrapCoreWithDatabaseReferences(viewData.core as Record<string, unknown>);

    viewData.webSearchStatus = ExternalInfoStatusEnum.active;
    viewData.isWebDataFetched = true;
    propertyView.data = viewData as any;
    propertyView.propertyType =
      extractNormalizedPropertyTypeFromViewPayload(
        viewData as Record<string, unknown>,
      ) ?? null;
    propertyView.hasConflicts =
      computeHasConflictsFromPropertyViewData(viewData);
    await this._propertyViewModelRepository.save(propertyView);

    return propertyView;
    } catch (err: unknown) {
      this.logger.error(
        `searchPropertyDetailsOnline failed for property ${propertyId}`,
        err instanceof Error ? err.stack : String(err),
      );
      try {
        const propertyView = await this._propertyViewModelRepository.findOne({
          where: { propertyId },
        });
        if (propertyView) {
          const viewData = { ...(propertyView.data as Record<string, any>) };
          viewData.webSearchStatus = ExternalInfoStatusEnum.failed;
          viewData.isWebDataFetched = false;
          propertyView.data = viewData as any;
          propertyView.hasConflicts = computeHasConflictsFromPropertyViewData(viewData);
          await this._propertyViewModelRepository.save(propertyView);
        }
      } catch {
        /* avoid masking original error */
      }
      throw err;
    }
  }

  //runs prompt to return a user friendly response in string format
  //the llm will find any brochures,flyers links as well.
  async getPropertyDetailLaymenSummary(propertyId: number) {
    if (!propertyId) {
      throw new BadRequestException('Property id is required');
    }

    const property = await this._propertyRepository.findOne({
      where: { id: propertyId },
    });
    if (!property) {
      throw new NotFoundException(`Property not found ${propertyId}.`);
    }

    const propertyView = await this._propertyViewModelRepository.findOne({
      where: { propertyId },
    });
    if (!propertyView) {
      throw new NotFoundException(
        `Property view not found for propertyId ${propertyId}.`,
      );
    }

    const viewData: Record<string, any> = { ...propertyView.data };
    ensurePropertyDetailCoreLayout(viewData);
    const core = viewData.core ?? {};

    const propertyContext: PropertyResearchContext = {
      parcelId: String(core.basicInfo?.parcelId?.value),
      latitude: core.basicInfo?.latitude?.value,
      longitude: core.basicInfo?.longitude?.value,
      address: String(core.location?.address?.value),
      county: String(core.location?.county?.value),
    };

    const webSearchLaymenSummaryResponse =
      await this._openAiManagerService.getPropertyDetailsLaymenSummary(
        propertyContext,
      );

    return webSearchLaymenSummaryResponse;
  }
}
