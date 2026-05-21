import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Job } from "bullmq";
import axios from "axios";
import { Repository } from "typeorm";
import {
  ExternalInfoModel,
  ExternalInfoStatusEnum,
  SourceTypeEnum,
} from "src/modules/property/entities/property-external-info.entity";
import { PropertyViewModel } from "src/modules/property/entities/property-view.entity";
import { AppEnv } from "src/helpers/env.helper";
import {
  mapBentonScraperData,
  mapWashingtonScraperData,
} from "src/helpers/scraper-mappers";
import {
  applyNonConflictingValues,
  buildSourceGroupedChainConflicts,
  ChainOfTitleSourceBlock,
  ConflictEntry,
  ConflictReference,
  detectMultiSourceFieldConflicts,
  hasAnyChainConflict,
  mergePrimaryChainFromSources,
  TaggedChainSource,
  TaggedSource,
  toPlainChainEntries,
  stripConflictingFieldsFromResponse,
} from "src/helpers/web-data-conflict.helper";
import {
  buildAssessorWebDataEnvelope,
  extractSourceUrlFromScraperPayload,
  getChainEntries,
  setChainEntries,
} from "src/helpers/property-view-reference.helper";
import { WEB_ASSESSOR_CHIP } from "src/modules/property/dtos/property-view-tagged.dto";
import {
  computeHasConflictsFromPropertyViewData,
} from "src/helpers/property-view-conflicts.helper";
import { extractNormalizedPropertyTypeFromViewPayload } from "src/helpers/property-type-normalize.helper";

function webAssessorConflictReference(
  sourceUrl: string | null | undefined,
): ConflictReference {
  const s = sourceUrl != null ? String(sourceUrl).trim() : "";
  return {
    link: s.length > 0 ? s : null,
    chip: WEB_ASSESSOR_CHIP,
    mediaId: null,
  };
}

/** Drop stale assessor block so we replace it with a fresh envelope only. */
function stripAssessorFromWebData(
  prior: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  if (!prior || typeof prior !== "object" || Array.isArray(prior)) return {};
  const { assessor: _a, ...rest } = prior;
  return { ...rest };
}

/** Flatten mapper `webData` (overflow) for {@link buildAssessorWebDataEnvelope} only. */
function flattenOverflowForAssessorEnvelope(
  webDataMap: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  if (!webDataMap || typeof webDataMap !== "object" || Array.isArray(webDataMap))
    return {};
  let flatData: Record<string, unknown> = {};
  let anyBlockShape = false;
  for (const v of Object.values(webDataMap)) {
    if (
      v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      "data" in v &&
      "reference" in v
    ) {
      anyBlockShape = true;
      const d = (v as { data?: unknown }).data;
      if (d && typeof d === "object" && !Array.isArray(d)) {
        Object.assign(flatData, d);
      }
    }
  }
  if (!anyBlockShape) {
    flatData = { ...webDataMap };
  }
  return flatData;
}

@Processor('scraper-queue')
export class ScraperProcessor extends WorkerHost{
    private readonly logger = new Logger(ScraperProcessor.name);
    private readonly baseUrl: string;

    constructor(
      @InjectRepository(ExternalInfoModel)
      private readonly externalInfoRepository: Repository<ExternalInfoModel>,
      @InjectRepository(PropertyViewModel)
      private readonly propertyViewRepository: Repository<PropertyViewModel>,
    ) {
        super()
        this.baseUrl = AppEnv("BACKEND_AI_BASE_URL", "http://localhost:8000");
     }
    
    async process(job: Job, token?: string): Promise<any> {
        this.logger.log(`Starting scraper job ${job.id}`);
        const { propertyId, county, apn } = job.data as {
          propertyId: number;
          county: string;
          apn: string;
        };

        const scraperUrl = `${this.baseUrl}/scrapper-tool/scrape-${encodeURIComponent(county)}/${encodeURIComponent(apn)}`;
        this.logger.log(`Initiating scraper request to: ${scraperUrl}`);

        try {
          const scraperResponse = await axios.get(scraperUrl, {
            headers: {
              "ngrok-skip-browser-warning": true,
            },
            timeout: 5 * 60 * 1000,
          });

          const rawScrapedDataObj = scraperResponse.data;
          const webDataResult =
            county === "washington"
              ? mapWashingtonScraperData(rawScrapedDataObj)
              : county === "benton"
                ? mapBentonScraperData(rawScrapedDataObj)
                : null;

          const externalInfo =
            (await this.externalInfoRepository.findOne({
              where: { propertyId, sourceType: SourceTypeEnum.scraper },
            })) ?? new ExternalInfoModel();

          externalInfo.propertyId = propertyId;
          externalInfo.sourceType = SourceTypeEnum.scraper;

          if (!webDataResult) {
            this.logger.warn(
              `No deterministic mapper for county "${county}", skipping web data`,
            );
            externalInfo.status = ExternalInfoStatusEnum.failed;
            externalInfo.data = {};
            externalInfo.sourceUrl = null;
            await this.externalInfoRepository.save(externalInfo);

            // Reload after slow scrape — web-search may have updated the row meanwhile.
            const freshOnMapperMiss = await this.propertyViewRepository.findOne({
              where: { propertyId },
            });
            if (!freshOnMapperMiss) {
              throw new Error(
                `Property view not found for property ${propertyId}`,
              );
            }
            const viewDataOnMiss = {
              ...(freshOnMapperMiss.data as Record<string, any>),
            } as Record<string, any>;
            viewDataOnMiss.isAssessorDataFetched = false;
            viewDataOnMiss.assessorStatus = ExternalInfoStatusEnum.failed;
            freshOnMapperMiss.data = viewDataOnMiss as any;
            freshOnMapperMiss.hasConflicts =
              computeHasConflictsFromPropertyViewData(viewDataOnMiss);
            await this.propertyViewRepository.save(freshOnMapperMiss);
            return;
          }

          externalInfo.status = ExternalInfoStatusEnum.active;
          externalInfo.data = webDataResult;
          externalInfo.rawData = rawScrapedDataObj;
          externalInfo.sourceUrl =
            extractSourceUrlFromScraperPayload(rawScrapedDataObj);
          await this.externalInfoRepository.save(externalInfo);

          // Reload after slow HTTP — WebSearchProcessor may have updated this row while
          // scraping; saving a row loaded at job start would drop that work and can rewind
          // updatedAt.
          const propertyView = await this.propertyViewRepository.findOne({
            where: { propertyId },
          });
          if (!propertyView) {
            throw new Error(`Property view not found for property ${propertyId}`);
          }

          const currentViewData = {
            ...(propertyView.data as Record<string, any>),
          } as Record<string, any>;

          const priorWebData = (currentViewData.webData ?? {}) as Record<
            string,
            unknown
          >;
          const priorFieldConflicts = (currentViewData.conflicts?.fields ??
            []) as ConflictEntry[];
          const priorChainConflicts = (currentViewData.conflicts
            ?.chainOfTitle ?? []) as ChainOfTitleSourceBlock[];

          const assessorRef = webAssessorConflictReference(
            externalInfo.sourceUrl,
          );
          const sources: TaggedSource[] = [
            { tag: "Database", data: currentViewData },
            {
              tag: WEB_ASSESSOR_CHIP,
              data: webDataResult,
              sourceReference: assessorRef,
            },
          ];
          const chainSources: TaggedChainSource[] = [
            {
              tag: "Database",
              chain: getChainEntries(currentViewData.core?.chainOfTitle),
            },
            {
              tag: "Assessor",
              chain: getChainEntries(webDataResult.core?.chainOfTitle),
              sourceReference: assessorRef,
            },
          ];

          const fieldConflicts = detectMultiSourceFieldConflicts(
            sources,
            priorFieldConflicts,
          );
          applyNonConflictingValues(currentViewData, sources, fieldConflicts);
          const chainConflictFound = hasAnyChainConflict(chainSources);
          if (!chainConflictFound) {
            const mergedChain = mergePrimaryChainFromSources(
              toPlainChainEntries(chainSources[0].chain),
              chainSources.slice(1),
            );
            setChainEntries(
              currentViewData.core as unknown as Record<string, unknown>,
              mergedChain,
              chainSources[1].sourceReference ??
                chainSources[0].sourceReference ??
                {},
            );
          } else {
            setChainEntries(
              currentViewData.core as unknown as Record<string, unknown>,
              [],
              {},
            );
          }

          const newChainBlocks: ChainOfTitleSourceBlock[] = chainConflictFound
            ? buildSourceGroupedChainConflicts(chainSources)
            : [];
          const existingChainTags = new Set(
            priorChainConflicts.map((b) => b.tag),
          );
          const mergedChainConflicts = [
            ...priorChainConflicts,
            ...newChainBlocks.filter((b) => !existingChainTags.has(b.tag)),
          ];

          currentViewData.conflicts = {
            fields: fieldConflicts,
            chainOfTitle: mergedChainConflicts,
          };
          stripConflictingFieldsFromResponse(currentViewData, fieldConflicts);

          const assessorLink =
            externalInfo.status === ExternalInfoStatusEnum.active
              ? externalInfo.sourceUrl
              : null;
          const assessorFlat = flattenOverflowForAssessorEnvelope(
            (webDataResult.webData ?? {}) as Record<string, unknown>,
          );
          currentViewData.webData = {
            ...stripAssessorFromWebData(priorWebData),
            ...buildAssessorWebDataEnvelope(
              assessorFlat,
              assessorLink ?? null,
            ),
          };
          currentViewData.isAssessorDataFetched = true;
          currentViewData.assessorStatus = ExternalInfoStatusEnum.active;

          propertyView.data = currentViewData as any;
          propertyView.propertyType =
            extractNormalizedPropertyTypeFromViewPayload(currentViewData) ?? null;
          propertyView.hasConflicts =
            computeHasConflictsFromPropertyViewData(currentViewData);

          await this.propertyViewRepository.save(propertyView);
        } catch (error) {
          this.logger.error(
            `Web data scraping/formatting failed for property ${propertyId}`,
            error instanceof Error ? error.stack : String(error),
          );
          await this.externalInfoRepository.update(
            { propertyId, sourceType: SourceTypeEnum.scraper },
            { status: ExternalInfoStatusEnum.failed, sourceUrl: null },
          );
          try {
            const pv = await this.propertyViewRepository.findOne({
              where: { propertyId },
            });
            if (pv) {
              const vd = {
                ...(pv.data as Record<string, any>),
              } as Record<string, any>;
              vd.assessorStatus = ExternalInfoStatusEnum.failed;
              vd.isAssessorDataFetched = false;
              pv.data = vd as any;
              pv.hasConflicts = computeHasConflictsFromPropertyViewData(vd);
              await this.propertyViewRepository.save(pv);
            }
          } catch {
            /* avoid masking original scraper error */
          }

          throw error;
        }
    }
}