import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { RealestateapiService } from '../realestateapi/realestateapi.service';
import {
  DeleteMultiPropertyDataRequest,
  PropertyListingRequest,
  PropertyRequest,
  PropertyViewListingSortBy,
  UpdatePropertyDetailsRequestV2,
  UpdatePropertyViewRequest,
} from './property.request';
import { SortDirection } from '../base/base.request';
import { REPORT_CONFIG } from 'src/constants/report.constant';
import { PropertyDetailRequest } from '../realestateapi/realestateapi.request';
import { PreciselyService } from '../precisely/precisely.service';

import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, IsNull, Repository } from 'typeorm';
import axios, { options } from 'axios';
import { PropertyModel } from './entities/property.entity';
import {
  MapToParcelBoundaryModel,
  MapToPOIs,
  MapToPropertyDetailsResponse,
  mapToLocationCountsListing,
  mapToPropertyTypesListing,
  mapToPropertyListing,
  mapToPropertyViewListing,
  MapToPropertyModel,
} from 'src/helpers/mapping.helper';
import { ByAddressRequest } from '../precisely/precisely.request';
import { ParcelBoundaryModel } from './entities/parcel-boundary.entity';
import { ParcelBoundaryV2 } from 'preciselyapis-client';
import { SaleHistoryModel } from './entities/sale-history.entity';
import momentTz from 'moment-timezone';
import { ZoneomicsService } from '../zoneomics/zoneomics.service';
import { ZoneDetailsResponseDto } from '../zoneomics/zoneomics.response';
import {
  BasicInfoResponse,
  PropertyDetailResponseV2,
} from './property.response';
import {
  detectMultiSourceFieldConflicts,
  applyNonConflictingValues,
  stripConflictingFieldsFromResponse,
  buildSourceGroupedChainConflicts,
  mergePrimaryChainFromSources,
  toPlainChainEntries,
  hasAnyChainConflict,
  ConflictsResult,
  TaggedSource,
  TaggedChainSource,
  ConflictReference,
} from 'src/helpers/web-data-conflict.helper';
import { WEB_ASSESSOR_CHIP } from './dtos/property-view-tagged.dto';
import { ListingRequest } from '../base/base.request';
import { DemographicModel } from './entities/demographic.entity';
import { LastSaleModel } from './entities/last-sale.entity';
import { LinkedPropertyInfoModel } from './entities/linked-property-info.entity';
import { LotInfoModel } from './entities/lot-info.entity';
import { OwnerInfoModel } from './entities/owner-info.entity';
import { PropertyInfoModel } from './entities/property-info.entity';
import { TaxInfoModel } from './entities/tax-info.entity';
import { AppEnv } from 'src/helpers/env.helper';
import {
  ExternalInfoModel,
  ExternalInfoStatusEnum,
  SourceTypeEnum,
} from './entities/property-external-info.entity';
import { PropertyViewModel } from './entities/property-view.entity';
import { cleanObject, dummyRawScrapedDataObj } from 'src/helpers/util.helper';
import {
  mapWashingtonScraperData,
  mapBentonScraperData,
} from 'src/helpers/scraper-mappers';
import { ensurePropertyDetailCoreLayout } from 'src/helpers/property-detail-core-layout.helper';
import {
  buildAssessorWebDataEnvelope,
  extractSourceUrlFromScraperPayload,
  getChainEntries,
  setChainEntries,
  wrapCoreWithDatabaseReferences,
} from 'src/helpers/property-view-reference.helper';
import { PropertyDocumentModel } from '../property-document/entities/propertyDocuments.entity';
import { MediaService } from '../media/media.service';
import { MessageResponseDto } from 'src/dtos/message-response.dto';
import { PropertySwotService } from '../property-swot/property-swot.service';
import { CustomFieldService } from '../custom-field/custom-field.service';
import { PropertyHelperService } from '../property-helper/property-helper.service';
import { PropertyComparableService } from '../property-comparable/property-comparable.service';
import { PropertyReportService } from '../property-report/property-report.service';
import {
  extractNormalizedPropertyTypeFromViewPayload,
  normalizePropertyType,
} from 'src/helpers/property-type-normalize.helper';
import { ListingResponse } from '../base/base.response';
import { computeHasConflictsFromPropertyViewData } from 'src/helpers/property-view-conflicts.helper';
import { ComparableListingByPropertyRequest } from '../property-comparable/dtos/property-comparable.request.dto';
import { WebsearchService } from '../websearch/websearch.service';
import { mapParcelBoundaryMapDetails } from 'src/helpers/mappers/report-data-map.mapper';
import { ParcelBoundaryMapDetailsDto } from 'src/dtos/parcel-boundary-map.dto';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';
import { deleteByPath } from 'src/helpers/delete-by-path';

function webAssessorConflictReference(
  sourceUrl: string | null | undefined,
): ConflictReference {
  const s = sourceUrl != null ? String(sourceUrl).trim() : '';
  return {
    link: s.length > 0 ? s : null,
    chip: WEB_ASSESSOR_CHIP,
    mediaId: null,
  };
}

@Injectable()
export class PropertyService {
  constructor(
    private readonly _realestateapiService: RealestateapiService,
    private readonly _preciselyService: PreciselyService,
    private readonly _zoneomicsService: ZoneomicsService,
    private readonly _propertySwotService: PropertySwotService,
    private readonly _customFieldService: CustomFieldService,
    private readonly _propertyHelperService: PropertyHelperService,
    private readonly _propertyComparableService: PropertyComparableService,
    private readonly _propertyReportService: PropertyReportService,
    private readonly _websearchService: WebsearchService,
    private readonly _openAiManagerService: OpenaiManagerService,

    @InjectRepository(PropertyModel)
    private _propertyModelRepository: Repository<PropertyModel>,
    @InjectRepository(DemographicModel)
    private _demographicsModelRepository: Repository<DemographicModel>,
    @InjectRepository(LastSaleModel)
    private _lastSaleModelRepository: Repository<LastSaleModel>,
    @InjectRepository(LinkedPropertyInfoModel)
    private _linkedPropertyInfoModelRepository: Repository<LinkedPropertyInfoModel>,
    @InjectRepository(LotInfoModel)
    private _lotInfoModelRepository: Repository<LotInfoModel>,
    @InjectRepository(OwnerInfoModel)
    private _ownerInfoModelRepository: Repository<OwnerInfoModel>,
    @InjectRepository(ParcelBoundaryModel)
    private _parcelBoundaryModelRepository: Repository<ParcelBoundaryModel>,
    @InjectRepository(PropertyInfoModel)
    private _propertyInfoModelRepository: Repository<PropertyInfoModel>,
    @InjectRepository(SaleHistoryModel)
    private _saleHistoryModelRepository: Repository<SaleHistoryModel>,
    @InjectRepository(TaxInfoModel)
    private _taxInfoModelRepository: Repository<TaxInfoModel>,
    @InjectRepository(ExternalInfoModel)
    private _externalInfoModelRepository: Repository<ExternalInfoModel>,
    @InjectRepository(PropertyViewModel)
    private _propertyViewModelRepository: Repository<PropertyViewModel>,
    @InjectRepository(PropertyDocumentModel)
    private _propertyDocumentModelRepository: Repository<PropertyDocumentModel>,
    private readonly _mediaService: MediaService,
  ) {}

  async getPropertyViewDetails(payload: PropertyRequest) {
    let propertyId = payload.propertyId;

    if (!propertyId && payload.realestatePropertyId) {
      const property = await this._propertyHelperService.fetchPropertyDataV2(
        {
          realestatePropertyId: payload.realestatePropertyId,
        } as PropertyRequest,
        true,
      );
      if (!property) return null;
      propertyId = property.id;
    }

    if (!propertyId) return null;

    const propertyView = await this._propertyViewModelRepository.findOne({
      where: { propertyId },
      relations: ['property'],
    });

    if (!propertyView) return null;

    if (payload.includeComparableListing) {
      try {
        await this._propertyComparableService.getComparableListing({
          propertyId,
        } as ComparableListingByPropertyRequest);
      } catch (error: any) {
        console.error(
          'Comparable listing fetch failed:',
          error?.message ?? error,
        );
      }
    }

    const viewPayload: Record<string, any> = {
      ...(propertyView.data as Record<string, any>),
    };
    ensurePropertyDetailCoreLayout(viewPayload);
    if (viewPayload.core && typeof viewPayload.core === 'object') {
      wrapCoreWithDatabaseReferences(
        viewPayload.core as Record<string, unknown>,
      );
    }

    //cached property view pe we will never run that prompt.

    return {
      propertyId,
      data: { ...viewPayload },
      id: undefined,
      realestatePropertyId: undefined,
      isComparableFetched: propertyView.isComparableFetched ?? false,
      isAssessorDataFetched: viewPayload.isAssessorDataFetched ?? false,
      isWebDataFetched: viewPayload.isWebDataFetched ?? false,
    };
  }

  async getPropertyDetails(payload: PropertyRequest) {
    let propertyId: number;
    if (!payload.propertyId && payload.realestatePropertyId) {
      const property = await this._propertyHelperService.fetchPropertyDataV2(
        {
          realestatePropertyId: payload.realestatePropertyId,
        } as PropertyRequest,
        true,
      );
      if (!property) {
        throw new NotFoundException(
          `Property not found with given realestatePropertyId ${payload.realestatePropertyId}`,
        );
      }
      propertyId = property.id;
    } else if (payload.propertyId) {
      propertyId = payload.propertyId;
    } else {
      throw new BadRequestException(
        'propertyId or realestatePropertyId is required',
      );
    }

    const propertyQueryBuilder =
      this._propertyModelRepository.createQueryBuilder('p');

    propertyQueryBuilder
      .leftJoinAndSelect('p.demographics', 'dg')
      .leftJoinAndSelect('p.lastSales', 'ls')
      .leftJoinAndSelect('p.linkedPropertyInfos', 'lpi')
      .leftJoinAndSelect('p.lotInfos', 'li')
      .leftJoinAndSelect('p.ownerInfos', 'oi')
      .leftJoinAndSelect('p.taxInfos', 'ti')
      .leftJoinAndSelect('p.saleHistories', 'sh')
      .leftJoinAndSelect('p.parcelBoundaries', 'pb')
      .leftJoinAndSelect('p.propertyInfos', 'pi')
      .leftJoinAndSelect('pi.address', 'a');

    propertyQueryBuilder.andWhere('p.id = :propertyId', { propertyId });
    const result = await propertyQueryBuilder.getOne();

    //checking the propertyViewModel here if found return it directly else run the following query builder and propertyDetail mapper
    //and then saving that response of the propertyDetail mapper in the json column of propertyView Table/
    let propertyView = await this._propertyViewModelRepository.findOne({
      where: { propertyId },
    });

    if (propertyView) {
      const viewPayload: Record<string, any> = {
        ...(propertyView.data as Record<string, any>),
      };
      ensurePropertyDetailCoreLayout(viewPayload);
      if (viewPayload.core && typeof viewPayload.core === 'object') {
        wrapCoreWithDatabaseReferences(
          viewPayload.core as Record<string, unknown>,
        );
      }
      // Comparable listing is on-demand via /property-comparable/comparable-listing only.

      //THIS ONE WOULD PROPBABLY NEVER WORK SINCE WE HAVE THIS NEW METHOD GETPROPERTYVIEWDETAILS FOR CACHED PROPERTY VIEW/
      return {
        propertyId,
        data: { ...viewPayload, polygon: new ParcelBoundaryMapDetailsDto() },
        id: undefined,
        realestatePropertyId: undefined,
        isComparableFetched: propertyView.isComparableFetched ?? false,
        isAssessorDataFetched: viewPayload.isAssessorDataFetched ?? false,
        isWebDataFetched: viewPayload.isWebDataFetched ?? false,
      };
    }

    if (!result) {
      throw new NotFoundException(
        `Property not found with given propertyId ${propertyId}`,
      );
    }

    let zoneomicsDetail: ZoneDetailsResponseDto | null = null;
    try {
      const address = result.propertyInfos?.[0]?.address?.address;
      const lat = result.propertyInfos?.[0]?.latitude;
      const lng = result.propertyInfos?.[0]?.longitude;
      if (address) {
        zoneomicsDetail = await this._zoneomicsService.getZoneDetails({
          address,
          lat,
          lng,
        });
      }
    } catch (error: any) {
      console.error('Zoneomics detail fetch failed:', error?.message ?? error);
    }

    const response: PropertyDetailResponseV2 = MapToPropertyDetailsResponse(
      result,
      zoneomicsDetail,
    );

    // Fetch comparable listings if requested
    if (payload.includeComparableListing) {
      try {
        await this._propertyComparableService.getComparableListing({
          propertyId,
        } as ComparableListingByPropertyRequest);
        response.isComparableFetched = true;
      } catch (error: any) {
        console.error('Comparable listing fetch failed:', error.message);
      }
    } else {
      response.isComparableFetched = false;
    }

    if (payload.includeAssessorData) {
      response.isAssessorDataFetched = false;
      let doScraping = true;
      let externalInfo: ExternalInfoModel | null = null;

      try {
        externalInfo = await this._externalInfoModelRepository.findOne({
          where: {
            propertyId,
            sourceType: SourceTypeEnum.scraper,
          },
        });
        if (externalInfo) {
          if (externalInfo.status == ExternalInfoStatusEnum.active) {
            doScraping = false;
            const savedData = { ...(externalInfo.data as any) };
            ensurePropertyDetailCoreLayout(savedData);
            response.webData = (savedData?.webData || {}) as Record<
              string,
              unknown
            >;
            response.isAssessorDataFetched = true;

            const sources: TaggedSource[] = [
              { tag: 'Database', data: response },
              {
                tag: 'Web',
                data: savedData,
                sourceReference: webAssessorConflictReference(
                  externalInfo.sourceUrl,
                ),
              },
            ];
            const chainSources: TaggedChainSource[] = [
              {
                tag: 'Database',
                chain: getChainEntries(response.core?.chainOfTitle),
              },
              {
                tag: 'Assessor',
                chain: getChainEntries(savedData?.core?.chainOfTitle),
                sourceReference: webAssessorConflictReference(
                  externalInfo.sourceUrl,
                ),
              },
            ];

            const fieldConflicts = detectMultiSourceFieldConflicts(sources);
            applyNonConflictingValues(response, sources, fieldConflicts);
            const chainConflictFound = hasAnyChainConflict(chainSources);
            if (!chainConflictFound) {
              const mergedChain = mergePrimaryChainFromSources(
                toPlainChainEntries(chainSources[0].chain),
                chainSources.slice(1),
              );
              setChainEntries(
                response.core as unknown as Record<string, unknown>,
                mergedChain,
                chainSources[1].sourceReference ??
                  chainSources[0].sourceReference ??
                  {},
              );
            } else {
              setChainEntries(
                response.core as unknown as Record<string, unknown>,
                [],
                {},
              );
            }
            response.conflicts = {
              fields: fieldConflicts,
              chainOfTitle: chainConflictFound
                ? buildSourceGroupedChainConflicts(chainSources)
                : [],
            };
            stripConflictingFieldsFromResponse(response, fieldConflicts);
          } else if (externalInfo.status == ExternalInfoStatusEnum.fetching) {
            const stuckMinutes =
              (Date.now() - new Date(externalInfo.updatedAt).getTime()) / 60000;
            if (stuckMinutes > 10) {
              doScraping = true;
            } else {
              doScraping = false;
              response.webData = {};
              response.conflicts = { fields: [] };
              response.isAssessorDataFetched = false;
            }
          } else if (externalInfo.status == ExternalInfoStatusEnum.inactive) {
            doScraping = false;
            response.webData = {};
            response.conflicts = { fields: [] };
            response.isAssessorDataFetched = false;
          } else if (externalInfo.status == ExternalInfoStatusEnum.failed) {
            doScraping = true;
          }
        }

        if (doScraping) {
          externalInfo = externalInfo ?? new ExternalInfoModel();
          externalInfo.propertyId = propertyId;
          externalInfo.sourceType = SourceTypeEnum.scraper;
          externalInfo.data = {};
          externalInfo.status = ExternalInfoStatusEnum.fetching;
          await this._externalInfoModelRepository.save(externalInfo);

          const rawCounty = result.propertyInfos?.[0]?.address?.county
            ?.toLowerCase()
            ?.trim();
          const county = rawCounty?.includes('benton')
            ? 'benton'
            : rawCounty?.includes('washington')
              ? 'washington'
              : rawCounty;
          const apn = response.core.basicInfo.parcelId.value;

          if (!county || !apn) {
            console.warn('Missing county or APN for web data scraping');
            response.webData = {};
            response.conflicts = { fields: [] };
          } else {
            const scraperBaseUrl = AppEnv(
              'BACKEND_AI_BASE_URL',
              'http://localhost:8000',
            );
            const scraperUrl = `${scraperBaseUrl}/scrapper-tool/scrape-${encodeURIComponent(county)}/${encodeURIComponent(apn)}`;
            let x_api_key = AppEnv('X_API_KEY', '').trim();
            console.log('Initiating scraper request to:', scraperUrl);
            const scraperResponse = await axios.get(scraperUrl, {
              headers: {
                'x-api-key': x_api_key,
                'ngrok-skip-browser-warning': true,
              },
              timeout: 5 * 60 * 1000, // 5 minutes
            });

            const rawScrapedDataObj = scraperResponse.data;

            const webDataResult =
              county === 'washington'
                ? mapWashingtonScraperData(rawScrapedDataObj)
                : county === 'benton'
                  ? mapBentonScraperData(rawScrapedDataObj)
                  : null;

            if (!webDataResult) {
              console.warn(
                `No deterministic mapper for county "${county}", skipping web data`,
              );
              response.webData = {};
              response.conflicts = { fields: [] };
              externalInfo.status = ExternalInfoStatusEnum.failed;
              externalInfo.data = {};
              externalInfo.sourceUrl = null;
              await this._externalInfoModelRepository.save(externalInfo);
            } else {
              externalInfo.status = ExternalInfoStatusEnum.active;
              externalInfo.data = webDataResult;
              externalInfo.rawData = rawScrapedDataObj;
              externalInfo.sourceUrl =
                extractSourceUrlFromScraperPayload(rawScrapedDataObj);

              // Scraper overflow only (flat key/value). Not PropertyWebDataMap until includeWebData wraps it (see below).
              response.webData = (webDataResult.webData ?? {}) as Record<
                string,
                unknown
              >;

              const sources: TaggedSource[] = [
                { tag: 'Database', data: response },
                {
                  tag: 'Web',
                  data: webDataResult,
                  sourceReference: webAssessorConflictReference(
                    externalInfo.sourceUrl,
                  ),
                },
              ];
              const chainSources: TaggedChainSource[] = [
                {
                  tag: 'Database',
                  chain: getChainEntries(response.core?.chainOfTitle),
                },
                {
                  tag: 'Assessor',
                  chain: getChainEntries(webDataResult.core?.chainOfTitle),
                  sourceReference: webAssessorConflictReference(
                    externalInfo.sourceUrl,
                  ),
                },
              ];

              const fieldConflicts = detectMultiSourceFieldConflicts(sources);
              applyNonConflictingValues(response, sources, fieldConflicts);
              const chainConflictFound = hasAnyChainConflict(chainSources);
              if (!chainConflictFound) {
                const mergedChain = mergePrimaryChainFromSources(
                  toPlainChainEntries(chainSources[0].chain),
                  chainSources.slice(1),
                );
                setChainEntries(
                  response.core as unknown as Record<string, unknown>,
                  mergedChain,
                  chainSources[1].sourceReference ??
                    chainSources[0].sourceReference ??
                    {},
                );
              } else {
                setChainEntries(
                  response.core as unknown as Record<string, unknown>,
                  [],
                  {},
                );
              }
              response.conflicts = {
                fields: fieldConflicts,
                chainOfTitle: chainConflictFound
                  ? buildSourceGroupedChainConflicts(chainSources)
                  : [],
              };
              stripConflictingFieldsFromResponse(response, fieldConflicts);

              externalInfo =
                await this._externalInfoModelRepository.save(externalInfo);
              response.isAssessorDataFetched =
                externalInfo.status == ExternalInfoStatusEnum.active;
            }
          }
        }
      } catch (error: any) {
        console.error(
          `Web data scraping/formatting failed for property ${propertyId}:`,
          error?.message ?? error,
        );
        response.webData = {};
        response.conflicts = { fields: [] };

        try {
          await this._externalInfoModelRepository.update(
            { propertyId, sourceType: SourceTypeEnum.scraper },
            { status: ExternalInfoStatusEnum.failed, sourceUrl: null },
          );
        } catch (_) {
          /* intentionally empty */
        }
      }

      // Wrap the raw webData into the assessor envelope shape.
      const assessorLink =
        externalInfo?.status === ExternalInfoStatusEnum.active
          ? externalInfo.sourceUrl
          : null;
      const wd = response.webData as unknown;
      let flatData: Record<string, unknown> = {};
      if (wd && typeof wd === 'object' && !Array.isArray(wd)) {
        const map = wd as Record<string, unknown>;
        let anyBlockShape = false;
        for (const v of Object.values(map)) {
          if (
            v &&
            typeof v === 'object' &&
            !Array.isArray(v) &&
            'data' in v &&
            'reference' in v
          ) {
            anyBlockShape = true;
            const d = (v as { data?: unknown }).data;
            if (d && typeof d === 'object' && !Array.isArray(d)) {
              Object.assign(flatData, d);
            }
          }
        }
        if (!anyBlockShape) {
          flatData = { ...map };
        }
      }
      // PropertyWebDataMap: the literal key "assessor" is set inside buildAssessorWebDataEnvelope (property-view-reference.helper.ts).
      (response as any).webData = buildAssessorWebDataEnvelope(
        flatData,
        assessorLink ?? null,
      );
    }

    // Re-check for an existing property_view (another request may have created
    // one while scraping was in progress) to avoid duplicate rows.
    const existingView = await this._propertyViewModelRepository.findOne({
      where: { propertyId },
    });
    const viewData = response as any;
    const normalizedType =
      extractNormalizedPropertyTypeFromViewPayload(viewData) ?? null;
    const hasConflicts = computeHasConflictsFromPropertyViewData(viewData);
    if (existingView) {
      existingView.data = viewData;
      existingView.propertyType = normalizedType;
      existingView.hasConflicts = hasConflicts;
      // Preserve isComparableFetched flag from existing view
      await this._propertyViewModelRepository.save(existingView);
    } else {
      await this._propertyViewModelRepository.save({
        propertyId,
        data: viewData,
        propertyType: normalizedType,
        hasConflicts,
        isComparableFetched: response.isComparableFetched,
      });
    }

    // Web-search enrichment: runs after property_view is persisted
    // (searchPropertyDetailsOnline requires an existing property_view row)
    if (payload.includeWebData) {
      try {
        const updatedView =
          await this._websearchService.searchPropertyDetailsOnline(propertyId);
        if (updatedView?.data) {
          const enrichedData = updatedView.data as Record<string, any>;
          ensurePropertyDetailCoreLayout(enrichedData);
          wrapCoreWithDatabaseReferences(
            enrichedData.core as Record<string, unknown>,
          );
          return {
            propertyId,
            data: {
              ...enrichedData,
              polygon: new ParcelBoundaryMapDetailsDto(),
            },
            id: undefined,
            realestatePropertyId: undefined,
            isComparableFetched: response.isComparableFetched,
            isAssessorDataFetched: response.isAssessorDataFetched ?? false,
            isWebDataFetched: true,
          };
        }
      } catch (error: any) {
        console.error(
          `Web-search enrichment failed for property ${propertyId}:`,
          error?.message ?? error,
        );
      }
    }

    return {
      propertyId: response.propertyId,
      data: {
        core: response.core,
        webData: response.webData,
        documentData: response.documentData,
        conflicts: response.conflicts,
        comparableListing: response.comparableListing,
        polygon: new ParcelBoundaryMapDetailsDto(),
      },
      id: undefined,
      realestatePropertyId: undefined,
      isComparableFetched: response.isComparableFetched,
      isAssessorDataFetched: response.isAssessorDataFetched ?? false,
      isWebDataFetched: response.isWebDataFetched ?? false,
    };
  }

  async testResponseCoreNARemoval(payload: PropertyRequest) {
    let propertyId: number;
    if (!payload.propertyId && payload.realestatePropertyId) {
      const property = await this._propertyHelperService.fetchPropertyDataV2(
        {
          realestatePropertyId: payload.realestatePropertyId,
        } as PropertyRequest,
        true,
      );
      if (!property) {
        throw new NotFoundException(
          `Property not found with given realestatePropertyId ${payload.realestatePropertyId}`,
        );
      }
      propertyId = property.id;
    } else if (payload.propertyId) {
      propertyId = payload.propertyId;
    } else {
      throw new BadRequestException(
        'propertyId or realestatePropertyId is required',
      );
    }

    const propertyQueryBuilder =
      this._propertyModelRepository.createQueryBuilder('p');

    propertyQueryBuilder
      .leftJoinAndSelect('p.demographics', 'dg')
      .leftJoinAndSelect('p.lastSales', 'ls')
      .leftJoinAndSelect('p.linkedPropertyInfos', 'lpi')
      .leftJoinAndSelect('p.lotInfos', 'li')
      .leftJoinAndSelect('p.ownerInfos', 'oi')
      .leftJoinAndSelect('p.taxInfos', 'ti')
      .leftJoinAndSelect('p.saleHistories', 'sh')
      .leftJoinAndSelect('p.parcelBoundaries', 'pb')
      .leftJoinAndSelect('p.propertyInfos', 'pi')
      .leftJoinAndSelect('pi.address', 'a');

    propertyQueryBuilder.andWhere('p.id = :propertyId', { propertyId });
    const result = await propertyQueryBuilder.getOne();

    //checking the propertyViewModel here if found return it directly else run the following query builder and propertyDetail mapper
    //and then saving that response of the propertyDetail mapper in the json column of propertyView Table/
    let propertyView = await this._propertyViewModelRepository.findOne({
      where: { propertyId },
    });

    if (propertyView) {
      const viewPayload: Record<string, any> = {
        ...(propertyView.data as Record<string, any>),
      };
      ensurePropertyDetailCoreLayout(viewPayload);
      if (viewPayload.core && typeof viewPayload.core === 'object') {
        wrapCoreWithDatabaseReferences(
          viewPayload.core as Record<string, unknown>,
        );
      }
      // Comparable listing is on-demand via /property-comparable/comparable-listing only.

      //THIS ONE WOULD PROPBABLY NEVER WORK SINCE WE HAVE THIS NEW METHOD GETPROPERTYVIEWDETAILS FOR CACHED PROPERTY VIEW/
      return {
        propertyId,
        data: { ...viewPayload },
        id: undefined,
        realestatePropertyId: undefined,
        isComparableFetched: propertyView.isComparableFetched ?? false,
        isAssessorDataFetched: viewPayload.isAssessorDataFetched ?? false,
        isWebDataFetched: viewPayload.isWebDataFetched ?? false,
      };
    }

    if (!result) {
      throw new NotFoundException(
        `Property not found with given propertyId ${propertyId}`,
      );
    }

    let zoneomicsDetail: ZoneDetailsResponseDto | null = null;
    try {
      const address = result.propertyInfos?.[0]?.address?.address;
      const lat = result.propertyInfos?.[0]?.latitude;
      const lng = result.propertyInfos?.[0]?.longitude;
      if (address) {
        zoneomicsDetail = await this._zoneomicsService.getZoneDetails({
          address,
          lat,
          lng,
        });
      }
    } catch (error: any) {
      console.error('Zoneomics detail fetch failed:', error?.message ?? error);
    }

    let response: PropertyDetailResponseV2 = MapToPropertyDetailsResponse(
      result,
      zoneomicsDetail,
    );

    //we wanna call the N/A value cleaner prompt at this point. because theres no webData, conflicts anything attached yet
    // so we can clean our core at this point
    let valuesToRemoveWithReasonsObject =
      await this._openAiManagerService.getCoreValuesCleaned(response.core);
    let temp: any = structuredClone(response);

    if (valuesToRemoveWithReasonsObject.valuesToRemove.length > 0) {
      valuesToRemoveWithReasonsObject.valuesToRemove.map((path) =>
        deleteByPath(temp?.core, path),
      );
    }
    response = temp;
    response = {
      ...response,
      reasonsOfRemoval: valuesToRemoveWithReasonsObject.reasonsOfRemoval,
    };
    return response;
  }

  async updatePropertyView(payload: UpdatePropertyViewRequest) {
    const propertyId = payload.propertyId;
    let propertyView = await this._propertyViewModelRepository.findOne({
      where: { propertyId },
    });
    if (!propertyView)
      throw new NotFoundException(
        `Property view not found for propertyId ${propertyId}`,
      );

    const temp = structuredClone(payload.data ?? {}) as any;
    ensurePropertyDetailCoreLayout(temp);
    const normalizedType =
      extractNormalizedPropertyTypeFromViewPayload(temp) ?? null;
    propertyView.data = temp;
    propertyView.propertyType = normalizedType;
    propertyView.hasConflicts = computeHasConflictsFromPropertyViewData(temp);
    // Keep existing isComparableFetched flag when updating view

    await this._propertyComparableService.updateComparableListingStatus(
      propertyId,
      payload?.data?.comparablePropertyIds ?? [],
    );

    if (
      payload.data?.swotData &&
      Object.keys(payload.data.swotData).length > 0
    ) {
      payload.data.swotData.propertyId = propertyId;
      await this._propertySwotService.patch(payload.data.swotData);
    }

    // Validate customFields entries against the DB before saving
    if (payload.customFields && payload.customFields.length > 0) {
      const ids = payload.customFields.map((cf) => cf.id);
      await this._customFieldService.validateFieldIds(ids);
    }

    return this._propertyViewModelRepository.save(propertyView);
  }

  async propertyListing(payload: PropertyListingRequest) {
    let p = this._propertyModelRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.propertyInfos', 'pi')
      .leftJoinAndSelect('pi.address', 'a');

    if (payload.location) {
      let [city, county] = payload.location.split(',').map((s) => s.trim());
      p.andWhere('a.city = :city AND a.county ILIKE :county', {
        city,
        county: `%${county}%`,
      });
    }

    if (payload.type) {
      p.andWhere('p.propertyType ILIKE :type', {
        type: `%${payload.type}%`,
      });
    }

    if (payload.search) {
      p.andWhere(`a.address ILIKE :search`, { search: `%${payload.search}%` });
    }

    const skip = (payload.page - 1) * payload.size;
    p.skip(skip).take(payload.size);

    let [properties, count] = await p.getManyAndCount();

    return mapToPropertyListing(properties, count, payload.page, payload.size);
  }

  async propertyViewListing(payload: PropertyListingRequest) {
    // Use a subquery to pick only the most recent property_view per property_id
    // so duplicate rows never surface in the listing.
    let q = this._propertyViewModelRepository
      .createQueryBuilder('pv')
      .leftJoinAndSelect('pv.property', 'p')
      .where(
        `pv.id IN (
          SELECT DISTINCT ON (sub.property_id) sub.id
          FROM property_view sub
          WHERE sub.deleted_at IS NULL
          ORDER BY sub.property_id, sub.updated_at DESC
        )`,
      );

    if (payload.location) {
      const county = payload.location.trim();
      q.andWhere(`pv.data->'core'->'location'->>'county' ILIKE :county`, {
        county: `%${county}%`,
      });
    }

    if (payload.type) {
      const normalizedType = normalizePropertyType(payload.type);
      if (normalizedType) {
        q.andWhere('pv.propertyType = :propertyType', {
          propertyType: normalizedType,
        });
      }
    }

    if (payload.search) {
      q.andWhere(`pv.data->'core'->'location'->>'address' ILIKE :search`, {
        search: `%${payload.search}%`,
      });
    }

    if (payload.hasConflicts != null) {
      q.andWhere('pv.hasConflicts = :hasConflicts', {
        hasConflicts: payload.hasConflicts,
      });
    }

    const sortColumnMap: Record<PropertyViewListingSortBy, string> = {
      [PropertyViewListingSortBy.ID]: 'pv.id',
      [PropertyViewListingSortBy.CREATED_AT]: 'pv.createdAt',
      [PropertyViewListingSortBy.UPDATED_AT]: 'pv.updatedAt',
    };
    const sortColumn =
      sortColumnMap[payload.sortBy ?? PropertyViewListingSortBy.UPDATED_AT];
    const sortDir: 'ASC' | 'DESC' =
      payload.sortOrder === SortDirection.ASC ? 'ASC' : 'DESC';

    q.orderBy(sortColumn, sortDir);

    const skip = (payload.page - 1) * payload.size;
    q.skip(skip).take(payload.size);

    const [propertyViews, count] = await q.getManyAndCount();

    return mapToPropertyViewListing(
      propertyViews,
      count,
      payload.page,
      payload.size,
    );
  }

  async locationCounts(payload: {
    page: number;
    size: number;
    search?: string;
  }) {
    const q = payload.search?.trim();
    const skip = (payload.page - 1) * payload.size;

    const whereSearch = q ? ` AND a.county ILIKE $1` : ``;
    const params: any[] = [];
    let i = 1;
    if (q) params.push(`%${q}%`);

    // total distinct counties matching filter
    const totalRows: { total: string }[] =
      await this._propertyModelRepository.query(
        `
      SELECT COUNT(*)::int AS total
      FROM (
        SELECT a.county AS county
        FROM property p
        INNER JOIN property_view pv ON pv.property_id = p.id AND pv.deleted_at IS NULL
        LEFT JOIN property_info pi ON pi.property_id = p.id AND pi.deleted_at IS NULL
        LEFT JOIN address a ON a.id = pi.address_id AND a.deleted_at IS NULL
        WHERE p.deleted_at IS NULL
          AND a.county IS NOT NULL
          ${whereSearch}
        GROUP BY a.county
      ) sub
      `,
        params,
      );
    const total = Number(totalRows?.[0]?.total ?? 0);

    // page of grouped counts
    const limitParam = `$${q ? 2 : 1}`;
    const offsetParam = `$${q ? 3 : 2}`;
    const pageParams = q
      ? [`%${q}%`, payload.size, skip]
      : [payload.size, skip];

    const rows: { location: string; count: string }[] =
      await this._propertyModelRepository.query(
        `
      SELECT a.county AS location, COUNT(DISTINCT p.id) AS count
      FROM property p
      INNER JOIN property_view pv ON pv.property_id = p.id AND pv.deleted_at IS NULL
      LEFT JOIN property_info pi ON pi.property_id = p.id AND pi.deleted_at IS NULL
      LEFT JOIN address a ON a.id = pi.address_id AND a.deleted_at IS NULL
      WHERE p.deleted_at IS NULL
        AND a.county IS NOT NULL
        ${whereSearch}
      GROUP BY a.county
      ORDER BY a.county
      LIMIT ${limitParam}
      OFFSET ${offsetParam}
      `,
        pageParams,
      );

    return mapToLocationCountsListing(rows, total, payload.page, payload.size);
  }

  async getPropertyViewListingPropertyTypes(payload: {
    page: number;
    size: number;
    search?: string;
  }): Promise<ListingResponse<string[]>> {
    const q = payload.search?.trim();
    const skip = (payload.page - 1) * payload.size;
    const params: any[] = [];
    let i = 1;
    let whereSearchSql = '';
    if (q) {
      whereSearchSql = `AND pv.property_type ILIKE $${i++}`;
      params.push(`%${q}%`);
    }
    const limitSql = `LIMIT $${i++}`;
    params.push(payload.size);
    const offsetSql = `OFFSET $${i++}`;
    params.push(skip);

    const totalParams = q ? [`%${q}%`] : [];
    const totalRows: { total: string }[] =
      await this._propertyViewModelRepository.query(
        `
      SELECT COUNT(*)::int AS total
      FROM (
        SELECT DISTINCT pv.property_type AS type
        FROM property_view pv
        INNER JOIN (
          SELECT DISTINCT ON (property_id) id
          FROM property_view
          WHERE deleted_at IS NULL
          ORDER BY property_id, updated_at DESC
        ) latest ON pv.id = latest.id
        WHERE pv.property_type IS NOT NULL AND TRIM(pv.property_type) <> ''
        ${q ? `AND pv.property_type ILIKE $1` : ``}
      ) sub
      `,
        totalParams,
      );
    const total = Number(totalRows?.[0]?.total ?? 0);

    const rows: { type: string }[] =
      await this._propertyViewModelRepository.query(
        `
      SELECT DISTINCT pv.property_type AS type
      FROM property_view pv
      INNER JOIN (
        SELECT DISTINCT ON (property_id) id
        FROM property_view
        WHERE deleted_at IS NULL
        ORDER BY property_id, updated_at DESC
      ) latest ON pv.id = latest.id
      WHERE pv.property_type IS NOT NULL AND TRIM(pv.property_type) <> ''
      ${whereSearchSql}
      ORDER BY pv.property_type
      ${limitSql}
      ${offsetSql}
      `,
        params,
      );
    const sorted = rows
      .map((r) => r.type)
      .filter((t) => t != null && String(t).trim() !== '')
      .sort((a, b) => a.localeCompare(b));
    return mapToPropertyTypesListing(sorted, total, payload.page, payload.size);
  }

  async deletePropertyDataAll() {
    const properties = await this._propertyModelRepository
      .createQueryBuilder('p')
      .innerJoin('p.propertyViews', 'pv', 'pv.deletedAt IS NULL')
      .where('p.deletedAt IS NULL')
      .select('p.id', 'id')
      .distinct(true)
      .getRawMany<{ id: number }>();

    for (const property of properties) {
      await this.deletePropertyDataById(property.id);
    }

    return true;
  }

  async deleteMultiPropertyDataByIds(payload: DeleteMultiPropertyDataRequest) {
    for (const propertyId of payload.propertyIds) {
      await this.deletePropertyDataById(propertyId);
    }

    return new MessageResponseDto(
      `Non-core data deleted for properties ${payload.propertyIds.join(', ')}`,
    );
  }

  async deletePropertyDataById(propertyId: number) {
    const property = await this._propertyModelRepository.findOne({
      where: { id: propertyId, deletedAt: IsNull() },
    });
    if (!property) {
      throw new NotFoundException(
        `Property not found with given propertyId ${propertyId}`,
      );
    }

    // 1. Property Documents & associated Media
    const propertyDocuments = await this._propertyDocumentModelRepository.find({
      where: { propertyId, deletedAt: IsNull() },
    });
    if (propertyDocuments.length > 0) {
      for (const doc of propertyDocuments) {
        await this._mediaService.markForDeletionById(doc.mediaId);
      }
      await this._propertyDocumentModelRepository.softDelete({ propertyId });
    }

    // 2. Property Reports
    await this._propertyReportService.softDeleteByPropertyId(propertyId);

    // 3. External Info (web-scraped data)
    await this._externalInfoModelRepository.softDelete({ propertyId });

    // 4. Property View (cached response)
    await this._propertyViewModelRepository.softDelete({ propertyId });

    // 5. Property Comparables (junction records only, not the referenced properties)
    await this._propertyComparableService.softDeleteByPropertyId(propertyId);

    // 6. Property SWOTs
    await this._propertySwotService.softDeleteByPropertyId(propertyId);

    return new MessageResponseDto(
      `Non-core data deleted for property ${propertyId}`,
    );
  }
}
