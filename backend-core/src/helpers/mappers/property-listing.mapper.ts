import momentTz from 'moment-timezone';
import { PropertyModel } from 'src/modules/property/entities/property.entity';
import { PropertyViewModel } from 'src/modules/property/entities/property-view.entity';
import { ListingResponse } from 'src/modules/base/base.response';
import {
  AssessmentAndTaxInformationResponse,
  BasicInfoResponse,
  ChainOfTitleEntryResponse,
  ComparablePropertyResponse,
  DevelopmentControlsResponse,
  LocationCountResponse,
  LocationResponse,
  LotInformationResponse,
  MortgageInformationResponse,
  PermittedLandUsesResponse,
  PropertyDetailCoreResponse,
  PropertyDetailResponseV2,
  PropertyResponse,
  PropertyViewListItemResponse,
  ZoningInformationResponse,
} from 'src/modules/property/property.response';
import { ZoneDetailsResponseDto } from 'src/modules/zoneomics/zoneomics.response';
import { TaggedStringListBlockDto } from 'src/modules/property/dtos/property-view-tagged.dto';
import { fmtCurrencyValue } from './mapping-format.util';
import { ensurePropertyDetailCoreLayout } from '../property-detail-core-layout.helper';
import {
  DATABASE_REFERENCE,
  setChainEntries,
  wrapTaggedScalar,
} from '../property-view-reference.helper';
import {
  hasAnyMeaningfulZoneomicsControl,
  hasUsableZoneomicsData,
  zoneomicsControlScalarToString,
} from './zoneomics.mapper';
import { mapParcelBoundaryMapDetails } from './report-data-map.mapper';
import { ParcelBoundaryMapDetailsDto } from 'src/dtos/parcel-boundary-map.dto';

const TAG = (s: string) => wrapTaggedScalar(s);

/** `{ reference, data: string[] }` like `webData.assessor` — one provenance for the whole list. */
function tagStringListBlock(arr: unknown) {
  if (!Array.isArray(arr) || arr.length === 0) return undefined;
  const strings = arr
    .map((x) => (x == null ? '' : String(x).trim()))
    .filter((s) => s.length > 0);
  if (strings.length === 0) return undefined;
  const block = new TaggedStringListBlockDto();
  block.reference = { ...DATABASE_REFERENCE };
  block.data = strings;
  return block;
}

/** Applies Zoneomics zone / PLU / controls onto `core` (tagged leaves, Database chip). */
export function mergeZoneomicsIntoPropertyDetailCore(
  core: PropertyDetailCoreResponse,
  zoneData: ZoneDetailsResponseDto,
): void {
  if (!hasUsableZoneomicsData(zoneData)) return;

  const zd = zoneData.zone_details;
  if (zd?.zone_code) {
    core.zoningInformation.zoningDistrict = TAG(zd.zone_code);
  }

  const plu = zoneData.permitted_land_uses;
  if (plu && typeof plu === 'object') {
    const pluOut = new PermittedLandUsesResponse();
    let hasPlu = false;
    const asR = tagStringListBlock(plu.as_of_right);
    if (asR) {
      pluOut.asOfRight = asR;
      hasPlu = true;
    }
    const cond = tagStringListBlock(plu.conditional_uses);
    if (cond) {
      pluOut.conditionalUses = cond;
      hasPlu = true;
    }
    const prohib = tagStringListBlock(plu.prohibited);
    if (prohib) {
      pluOut.prohibited = prohib;
      hasPlu = true;
    }

    const boolFields: Array<[keyof PermittedLandUsesResponse, string]> = [
      ['singleFamilyPermitted', 'single_family_permitted'],
      ['twoFamilyPermitted', 'two_family_permitted'],
      ['multiFamilyPermitted', 'multi_family_permitted'],
      ['commercialUsesPermitted', 'commercial_uses_permitted'],
      ['industrialUsesPermitted', 'industrial_uses_permitted'],
      ['aduLocalPermitted', 'adu_local_permitted'],
      ['aduStatePermitted', 'adu_state_permitted'],
      ['shortTermRentalsPermitted', 'short_term_rentals_permitted'],
    ];
    for (const [outKey, inKey] of boolFields) {
      const rawVal = (plu as Record<string, unknown>)[inKey];
      if (typeof rawVal === 'boolean') {
        (pluOut as Record<string, unknown>)[outKey as string] = TAG(
          rawVal ? 'Yes' : 'No',
        );
        hasPlu = true;
      }
    }
    if (hasPlu) core.permittedLandUses = pluOut;
  }

  const ctrl = zoneData.controls;
  if (ctrl && typeof ctrl === 'object') {
    const c = ctrl as Record<string, unknown>;
    /**
     * Only attach `developmentControls` when at least one of the specific fields
     * we expose would serialize to something other than "N/A". Zoneomics may return
     * other meaningful control keys we do not map; in that case we should not emit
     * a full `developmentControls` object of N/A values.
     */
    const hasMeaningfulMappedDevControl = (() => {
      const mappedKeys = [
        'max_far',
        'max_coverage',
        'max_impervious_coverage_percentage',
        'max_density_du_per_acre',
        'minimum_building_area_sq_ft',
        'minimum_lot_area_sq_ft',
        'minimum_lot_width_ft',
        'minimum_buildable_street_frontage',
        'minimum_front_setback_ft',
        'minimum_side_setback_ft',
        'minimum_rear_setback_ft',
        'min_side_yard_at_least_one_ft',
        'min_side_yard_both_ft',
        'min_landscaped_space_percentage',
        'maximum_building_height_ft',
      ];
      for (const k of mappedKeys) {
        if (zoneomicsControlScalarToString(c[k]) !== 'N/A') return true;
      }
      return false;
    })();

    if (hasMeaningfulMappedDevControl && hasAnyMeaningfulZoneomicsControl(c)) {
      const devStr = (k: string) => TAG(zoneomicsControlScalarToString(c[k]));
      const dev = new DevelopmentControlsResponse();
      dev.maxFar = devStr('max_far');
      dev.maxCoverage = devStr('max_coverage');
      dev.maxImperviousCoveragePercentage = devStr(
        'max_impervious_coverage_percentage',
      );
      dev.maxDensityDuPerAcre = devStr('max_density_du_per_acre');
      dev.minimumBuildingAreaSqFt = devStr('minimum_building_area_sq_ft');
      dev.minimumLotAreaSqFt = devStr('minimum_lot_area_sq_ft');
      dev.minimumLotWidthFt = devStr('minimum_lot_width_ft');
      dev.minimumBuildableStreetFrontage = devStr(
        'minimum_buildable_street_frontage',
      );
      dev.minimumFrontSetbackFt = devStr('minimum_front_setback_ft');
      dev.minimumSideSetbackFt = devStr('minimum_side_setback_ft');
      dev.minimumRearSetbackFt = devStr('minimum_rear_setback_ft');
      dev.minSideYardAtLeastOneFt = devStr('min_side_yard_at_least_one_ft');
      dev.minSideYardBothFt = devStr('min_side_yard_both_ft');
      dev.minLandscapedSpacePercentage = devStr(
        'min_landscaped_space_percentage',
      );
      dev.maximumBuildingHeightFt = devStr('maximum_building_height_ft');
      core.developmentControls = dev;
    }

    const fsStr = zoneomicsControlScalarToString(c.minimum_front_setback_ft);
    if (fsStr !== 'N/A' && fsStr.trim() !== '') {
      core.zoningInformation.frontSetback = TAG(fsStr);
    }
  }
}

export function MapToPropertyDetailsResponse(
  property: PropertyModel,
  zoneomicsDetail?: ZoneDetailsResponseDto | null,
) {
  const result = new PropertyDetailResponseV2();
  result.isComparableFetched = false;
  result.conflicts = { fields: [] };
  result.propertyId = property.id;

  result.core = new PropertyDetailCoreResponse();
  const core = result.core;
  core.basicInfo = new BasicInfoResponse();
  // const lastTransactionDetails = new LastTransactionDetailsResponse();
  // core.lastTransactionDetails = lastTransactionDetails;
  core.location = new LocationResponse();
  core.lotInformation = new LotInformationResponse();
  core.zoningInformation = new ZoningInformationResponse();
  core.assessmentAndTaxInformation = new AssessmentAndTaxInformationResponse();
  core.mortgageInformation = new MortgageInformationResponse();

  //MAPPING BASIC INFO
  core.basicInfo.propertyType = TAG(property.propertyType ?? 'N/A');
  core.basicInfo.parcelId = TAG(property.lotInfos[0].apn ?? 'N/A');
  core.basicInfo.owner = TAG(property.ownerInfos[0].owner1FullName ?? 'N/A');
  //checked if corpateOwned is true or owner occupied is true else just Absentee owner.
  core.basicInfo.occupancy = TAG(
    property.corporateOwned
      ? 'Corporate Owned'
      : property.ownerOccupied
        ? 'Owner Occupied'
        : 'Absentee Owner',
  );

  //basically checking if only both lotAcres and lotSquareFeet exist or just one of them exist.
  core.basicInfo.siteArea = TAG(
    property.lotInfos[0].lotAcres && property.lotInfos[0].lotSquareFeet
      ? `${property.lotInfos[0].lotAcres} acres (${property.lotInfos[0].lotSquareFeet} sqft)`
      : property.lotInfos[0].lotAcres
        ? `${property.lotInfos[0].lotAcres} acres`
        : property.lotInfos[0].lotSquareFeet
          ? `${property.lotInfos[0].lotSquareFeet} sqft`
          : 'N/A',
  );
  core.basicInfo.buildingArea = TAG(
    `${property.propertyInfos[0].buildingSquareFeet ?? 'N/A'} sqft`,
  );
  core.basicInfo.yearBuilt = TAG(
    `${property.propertyInfos[0].yearBuilt ?? 'N/A'}`,
  );
  core.basicInfo.liens = TAG(property.lien == true ? 'Yes' : 'No');
  core.basicInfo.judgments = TAG(property.judgment == true ? 'Yes' : 'No');
  core.basicInfo.currentMlsStatus = TAG(property.mlsStatus ?? 'N/A');
  core.basicInfo.longitude = TAG(
    `${property.propertyInfos[0].longitude ?? 'N/A'}`,
  );
  core.basicInfo.latitude = TAG(
    `${property.propertyInfos[0].latitude ?? 'N/A'} `,
  );

  //MAPPING LAST TRANSACTION DETAILS
  // lastTransactionDetails.date = TAG(
  //   property.lastSales[0].saleDate?.toString() ?? 'N/A',
  // );
  // lastTransactionDetails.transactionType = TAG(
  //   property.lastSales[0].transactionType ?? 'N/A',
  // );
  // lastTransactionDetails.price = TAG(
  //   fmtCurrencyValue(property.lastSales[0].saleAmount),
  // );
  // lastTransactionDetails.pricePerSf = TAG(
  //   fmtCurrencyValue(property.propertyInfos[0].pricePerSquareFoot),
  // );
  // lastTransactionDetails.seller = TAG(
  //   property.lastSales[0].sellerNames ?? 'N/A',
  // );
  // lastTransactionDetails.buyer = TAG(property.lastSales[0].buyerNames ?? 'N/A');
  // lastTransactionDetails.instrument = TAG(
  //   property.lastSales[0].documentType ?? 'N/A',
  // );
  // lastTransactionDetails.source = TAG(
  //   property.lastSales[0].documentNumber ?? 'N/A',
  // );
  // lastTransactionDetails.purchaseMethod = TAG(
  //   property.lastSales[0].purchaseMethod ?? 'N/A',
  // );

  // if (
  //   lastTransactionDetails.date.value === 'N/A' &&
  //   (lastTransactionDetails.price.value === 'N/A' ||
  //     lastTransactionDetails.price.value === '0') &&
  //   lastTransactionDetails.seller.value === 'N/A' &&
  //   lastTransactionDetails.buyer.value === 'N/A'
  // )
  //   delete core.lastTransactionDetails;

  //MAPPING LOCATION
  core.location.address = TAG(
    property.propertyInfos[0].address.address ?? 'N/A',
  );
  core.location.city = TAG(property.propertyInfos[0].address.city);
  core.location.state = TAG(property.propertyInfos[0].address.state);
  core.location.county = TAG(property.propertyInfos[0].address.county ?? 'N/A');
  core.location.censusTract = TAG(property.lotInfos[0].censusTract ?? 'N/A');
  core.location.censusBlock = TAG(property.lotInfos[0].censusBlock ?? 'N/A');
  core.location.legalDescription = TAG(
    property.lotInfos[0].legalDescription ?? 'N/A',
  );
  core.location.nearbyLandmarks = TAG(property.nearbyLandmarks ?? 'N/A');

  //MAPPING LOT INFO
  core.lotInformation.lotWidth = TAG(
    property.lotInfos[0].lotWidthFeet != null
      ? `${Number(property.lotInfos[0].lotWidthFeet).toLocaleString('en-US')} ft`
      : 'N/A',
  );
  core.lotInformation.lotDepth = TAG(
    property.lotInfos[0].lotDepthFeet != null
      ? `${Number(property.lotInfos[0].lotDepthFeet).toLocaleString('en-US')} ft`
      : 'N/A',
  );
  core.lotInformation.frontage = TAG(
    property.lotInfos[0].lotWidthFeet != null
      ? `${Number(property.lotInfos[0].lotWidthFeet).toLocaleString('en-US')} ft`
      : 'N/A',
  );
  core.lotInformation.elevation = TAG('N/A');
  core.lotInformation.floodplain = TAG(property.floodZoneDescription ?? 'N/A');

  //MAPPING ZONING INFO
  core.zoningInformation.zoningDistrict = TAG(
    property.lotInfos[0].zoning ?? 'N/A',
  );
  core.zoningInformation.landUse = TAG(property.lotInfos[0].landUse ?? 'N/A');
  core.zoningInformation.propertyUse = TAG(
    property.lotInfos[0].propertyUse ?? 'N/A',
  );
  core.zoningInformation.frontSetback = TAG('N/A');
  core.zoningInformation.parking = TAG(
    `${property.propertyInfos[0].parkingSpaces ?? 'N/A'}`,
  );
  core.zoningInformation.propertyClass = TAG(
    property.lotInfos[0].propertyClass ?? 'N/A',
  );

  //MAPPING ASSESSMENT AND TAX INFO
  core.assessmentAndTaxInformation.assessmentYear = TAG(
    `${property.taxInfos[0].assessmentYear ?? 'N/A'} `,
  );
  core.assessmentAndTaxInformation.landValue = TAG(
    fmtCurrencyValue(property.taxInfos[0].assessedLandValue),
  );
  core.assessmentAndTaxInformation.buildingValue = TAG(
    fmtCurrencyValue(property.taxInfos[0].assessedImprovementValue),
  );
  core.assessmentAndTaxInformation.totalAssessed = TAG(
    fmtCurrencyValue(property.taxInfos[0].assessedValue),
  );
  core.assessmentAndTaxInformation.marketValue = TAG(
    fmtCurrencyValue(property.taxInfos[0].marketValue),
  );
  core.assessmentAndTaxInformation.taxesDue = TAG(
    fmtCurrencyValue(property.taxInfos[0].taxAmount),
  );
  core.assessmentAndTaxInformation.taxYear = TAG(
    `${property.taxInfos[0].year ?? 'N/A'}`,
  );
  core.assessmentAndTaxInformation.marketLandValue = TAG(
    fmtCurrencyValue(property.taxInfos[0].marketLandValue),
  );
  core.assessmentAndTaxInformation.marketImprovementValue = TAG(
    fmtCurrencyValue(property.taxInfos[0].marketImprovementValue),
  );
  core.assessmentAndTaxInformation.taxableLandValue = TAG('N/A');
  core.assessmentAndTaxInformation.taxableBuildingValue = TAG('N/A');
  core.assessmentAndTaxInformation.taxableTotalValue = TAG('N/A');

  //MAPPING MORTGAGE INFORMATION
  core.mortgageInformation.currentMortgageBalance = TAG(
    fmtCurrencyValue(property.openMortgageBalance),
  );
  core.mortgageInformation.mortgageHolder = TAG('N/A');
  core.mortgageInformation.monthlyPayment = TAG(
    fmtCurrencyValue(property.estimatedMortgagePayment),
  );
  core.mortgageInformation.loanType = TAG(property.loanTypeCodeFirst ?? 'N/A');
  core.mortgageInformation.equityPosition = TAG(
    `${property.equityPercent ?? 'N/A'}`,
  );
  core.mortgageInformation.estimatedEquity = TAG(
    fmtCurrencyValue(property.estimatedEquity),
  );

  //MAPPING CHAIN OF TITLE
  const saleHistories = property.saleHistories ?? [];
  const chainEntries = saleHistories.map((sh) => ({
    date: sh.saleDate ? momentTz(sh.saleDate).format('Do MMM, YYYY') : 'N/A',
    seller: sh.sellerNames ?? 'N/A',
    buyer: sh.buyerNames ?? 'N/A',
    price: fmtCurrencyValue(sh.saleAmount),
    instrument: sh.documentType ?? 'N/A',
    source: sh.documentNumber ? `Doc#${sh.documentNumber}` : 'N/A',
    transactionType: sh.transactionType ?? 'N/A',
    purchaseMethod: sh.purchaseMethod ?? 'N/A',
  }));
  setChainEntries(
    core as unknown as Record<string, unknown>,
    chainEntries,
    DATABASE_REFERENCE,
  );

  if (zoneomicsDetail) {
    mergeZoneomicsIntoPropertyDetailCore(core, zoneomicsDetail);
  }

  return result;
}

export function MapToComparablePropertyResponse(
  property: PropertyModel,
  comparablesMap?: Map<number, boolean>,
): ComparablePropertyResponse {
  const result = new ComparablePropertyResponse();
  result.polygon = new ParcelBoundaryMapDetailsDto();

  result.id = property.id;
  result.realestatePropertyId = property.realEstatePropertyId;
  result.address = property.propertyInfos?.[0]?.address?.address ?? 'N/A';
  result.apn = property.lotInfos[0].apn ?? 'N/A';
  result.type = property.propertyType ?? 'N/A';
  result.buildingArea = property.propertyInfos?.[0]?.buildingSquareFeet
    ? `${property.propertyInfos[0].buildingSquareFeet} sqft`
    : 'N/A';
  result.siteSize = property.lotInfos?.[0]?.lotSquareFeet
    ? `${property.lotInfos[0].lotSquareFeet} sqft`
    : 'N/A';
  const saleAmount =
    property.lastSales?.[0]?.saleAmount ?? property.lastSalePrice;
  result.salePrice =
    saleAmount && Number(saleAmount) !== 0
      ? `$${Number(saleAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '$0.00';
  result.saleDate =
    property.lastSales?.[0]?.saleDate?.toString() ??
    property.lastSaleDate ??
    'N/A';
  const ppsf = property.propertyInfos?.[0]?.pricePerSquareFoot;
  result.pricePerSF =
    ppsf && Number(ppsf) !== 0
      ? `$${Number(ppsf).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '$0.00';
  result.zoning = property.lotInfos?.[0]?.zoning ?? 'N/A';
  result.yearBuilt =
    property.propertyInfos?.[0]?.yearBuilt &&
    property.propertyInfos[0].yearBuilt !== 0
      ? `${property.propertyInfos[0].yearBuilt}`
      : 'N/A';
  result.longitude = property.propertyInfos?.[0]?.longitude;
  result.latitude = property.propertyInfos?.[0]?.latitude;
  result.isActive = comparablesMap?.get(property.id) ?? false;

  const parcelBoundary = property?.parcelBoundaries?.[0];
  if (parcelBoundary) {
    const mapDetails = mapParcelBoundaryMapDetails(parcelBoundary);
    result.polygon.center_coordinates = mapDetails.center_coordinates;
    result.polygon.coordinates = mapDetails.coordinates;
  }
  return result;
}

export function MapToComparablePropertyListResponse(
  properties: PropertyModel[],
  comparablesMap?: Map<number, boolean>,
): ComparablePropertyResponse[] {
  return properties.map((property) =>
    MapToComparablePropertyResponse(property, comparablesMap),
  );
}

export function mapToLocationCountResponse(row: {
  location: string;
  count: string;
}): LocationCountResponse {
  const item = new LocationCountResponse();
  item.location = row.location;
  item.count = parseInt(row.count);
  return item;
}

export function mapToLocationCounts(
  rows: { location: string; count: string }[],
): LocationCountResponse[] {
  return rows.map((row) => mapToLocationCountResponse(row));
}

export function mapToLocationCountsListing(
  rows: { location: string; count: string }[],
  total: number,
  page: number,
  size: number,
) {
  const result = new ListingResponse<LocationCountResponse[]>();
  result.total = total;
  result.pageSize = size;
  result.currentPage = page;
  result.data = mapToLocationCounts(rows);
  result.hasPrevPage = page > 1;
  result.hasNextPage = page * size < total;
  return result;
}

export function mapToPropertyTypesListing(
  types: string[],
  total: number,
  page: number,
  size: number,
) {
  const result = new ListingResponse<string[]>();
  result.total = total;
  result.pageSize = size;
  result.currentPage = page;
  result.data = types;
  result.hasPrevPage = page > 1;
  result.hasNextPage = page * size < total;
  return result;
}

export function mapToPropertyListing(
  properties: PropertyModel[],
  count: number,
  page: number,
  size: number,
  // locationMetaData,
) {
  const result = new ListingResponse<PropertyResponse[]>();

  // result.total = count;
  // result.locationMetaData = locationMetaData;
  result.total = count;
  result.pageSize = size;
  result.currentPage = page;
  result.data = properties.map((property) => {
    const item = new PropertyResponse();

    item.id = property.id;
    item.propertyName = property.propertyInfos?.[0]?.address?.address ?? 'N/A';
    item.location = `${property.propertyInfos?.[0]?.address?.city ?? 'Unknown'}, ${property.propertyInfos?.[0]?.address?.county ?? 'Unknown'}`;
    item.type = property.propertyType ?? 'N/A';
    item.conflicts = property.lien || property.judgment ? 'Yes' : 'No';
    item.createdAt = property.createdAt;

    return item;
  });

  if (!result.data) {
    result.data = [];
  }
  return result;
}

export function mapToPropertyViewListing(
  propertyViews: PropertyViewModel[],
  count: number,
  page: number,
  size: number,
) {
  const result = new ListingResponse<PropertyViewListItemResponse[]>();

  result.total = count;
  result.pageSize = size;
  result.currentPage = page;
  result.data = propertyViews.map((pv) => {
    const item = new PropertyViewListItemResponse();
    const data: Record<string, any> = { ...pv.data };
    ensurePropertyDetailCoreLayout(data);
    const core = data.core;

    // item.id = pv.id;
    item.propertyId = pv.propertyId;
    item.createdAt = pv.createdAt;
    item.updatedAt = pv.updatedAt;
    item.propertyName = core?.location?.address?.value || 'N/A';
    item.location = core?.location?.county?.value || 'Unknown';
    item.type = core?.basicInfo?.propertyType?.value || 'N/A';
    const hasConflicts =
      data?.conflicts?.fields?.length > 0 ||
      (Array.isArray(data?.conflicts?.chainOfTitle) &&
        data.conflicts.chainOfTitle.length > 1);
    item.conflicts = hasConflicts ? 'Yes' : 'No';

    return item;
  });

  if (!result.data) {
    result.data = [];
  }
  return result;
}
