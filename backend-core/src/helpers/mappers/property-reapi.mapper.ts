import { PropertyModel } from 'src/modules/property/entities/property.entity';
import {
  AddressDto,
  DemographicsDto,
  LastSaleDto,
  LinkedPropertiesDto,
  LotInfoDto,
  OwnerInfoDto,
  PropertyDetailResponse,
  PropertyInfoDto,
  SaleHistoryDto,
  TaxInfoDto,
} from 'src/modules/realestateapi/realestateapi.response';
import { DemographicModel } from 'src/modules/property/entities/demographic.entity';
import { LastSaleModel } from 'src/modules/property/entities/last-sale.entity';
import { LinkedPropertyInfoModel } from 'src/modules/property/entities/linked-property-info.entity';
import { LotInfoModel } from 'src/modules/property/entities/lot-info.entity';
import { OwnerInfoModel } from 'src/modules/property/entities/owner-info.entity';
import { AddressModel } from 'src/modules/property/entities/address.entity';
import { PropertyInfoModel } from 'src/modules/property/entities/property-info.entity';
import { TaxInfoModel } from 'src/modules/property/entities/tax-info.entity';
import { SaleHistoryModel } from 'src/modules/property/entities/sale-history.entity';

export function MapToPropertyModel(
  propertyDetailResponseData: PropertyDetailResponse,
): PropertyModel {
  const property = new PropertyModel();

  // --- 1. CRITICAL FIELDS (NOT NULL in DB) ---
  // Ensuring propertyType never hits the DB as null
  property.propertyType = propertyDetailResponseData.propertyType ?? 'Other';
  property.realEstatePropertyId = propertyDetailResponseData.id;

  // --- 2. BOOLEAN FIELDS (Safe Defaults) ---
  property.MFH2to4 = !!propertyDetailResponseData.MFH2to4;
  property.MFH5plus = !!propertyDetailResponseData.MFH5plus;
  property.absenteeOwner = !!propertyDetailResponseData.absenteeOwner;
  property.assumable = !!propertyDetailResponseData.assumable;
  property.auction = !!propertyDetailResponseData.auction;
  property.bankOwned = !!propertyDetailResponseData.bankOwned;
  property.cashBuyer = !!propertyDetailResponseData.cashBuyer;
  property.cashSale = !!propertyDetailResponseData.cashSale;
  property.corporateOwned = !!propertyDetailResponseData.corporateOwned;
  property.death = !!propertyDetailResponseData.death;
  property.deathTransfer = !!propertyDetailResponseData.deathTransfer;
  property.deedInLieu = !!propertyDetailResponseData.deedInLieu;
  property.inherited = !!propertyDetailResponseData.inherited;
  property.investorBuyer = !!propertyDetailResponseData.investorBuyer;
  property.lien = !!propertyDetailResponseData.lien;
  property.mlsActive = !!propertyDetailResponseData.mlsActive;
  property.mlsCancelled = !!propertyDetailResponseData.mlsCancelled;
  property.mlsFailed = !!propertyDetailResponseData.mlsFailed;
  property.mlsHasPhotos = !!propertyDetailResponseData.mlsHasPhotos;
  property.mlsPending = !!propertyDetailResponseData.mlsPending;
  property.mlsSold = !!propertyDetailResponseData.mlsSold;
  property.mobileHome = !!propertyDetailResponseData.mobileHome;
  property.ownerOccupied = !!propertyDetailResponseData.ownerOccupied;
  property.preForeclosure = !!propertyDetailResponseData.preForeclosure;
  property.privateLender = !!propertyDetailResponseData.privateLender;
  property.quitClaim = !!propertyDetailResponseData.quitClaim;
  property.sheriffsDeed = !!propertyDetailResponseData.sheriffsDeed;
  property.spousalDeath = !!propertyDetailResponseData.spousalDeath;
  property.taxLien = !!propertyDetailResponseData.taxLien;
  property.trusteeSale = !!propertyDetailResponseData.trusteeSale;
  property.vacant = !!propertyDetailResponseData.vacant;
  property.warrantyDeed = !!propertyDetailResponseData.warrantyDeed;
  // console.log("🚀 ~ MapToPropertyModel ~ warrantyDeed:", warrantyDeed)

  // --- 3. NULLABLE STRING/NUMBER FIELDS (Safe Assignments) ---
  const data = propertyDetailResponseData;

  if (data.adjustableRate != null)
    property.adjustableRate = data.adjustableRate;
  if (data.equity != null) property.equity = data.equity;
  if (data.equityPercent != null)
    property.equityPercent = data.equityPercent;
  if (data.estimatedEquity != null)
    property.estimatedEquity = data.estimatedEquity;
  if (data.estimatedMortgageBalance != null)
    property.estimatedMortgageBalance = data.estimatedMortgageBalance;
  if (data.estimatedMortgagePayment != null)
    property.estimatedMortgagePayment = data.estimatedMortgagePayment;
  if (data.estimatedValue != null)
    property.estimatedValue = data.estimatedValue;
  if (data.floodZone != null) property.floodZone = data.floodZone;
  if (data.floodZoneDescription != null)
    property.floodZoneDescription = data.floodZoneDescription;
  if (data.floodZoneType != null)
    property.floodZoneType = data.floodZoneType;
  if (data.freeClear != null) property.freeClear = data.freeClear;
  if (data.highEquity != null) property.highEquity = data.highEquity;
  if (data.inStateAbsenteeOwner != null)
    property.inStateAbsenteeOwner = data.inStateAbsenteeOwner;
  if (data.judgment != null) property.judgment = data.judgment;
  if (data.lastSaleDate != null)
    property.lastSaleDate = data.lastSaleDate;
  if (data.lastSalePrice != null)
    property.lastSalePrice = data.lastSalePrice;

  if (data.lastUpdateDate != null && data.lastUpdateDate !== 'N/A') {
    const parsedDate = new Date(data.lastUpdateDate);
    if (!isNaN(parsedDate.getTime())) {
      property.lastUpdateDate = parsedDate;
    }
  }
  if (data.loanTypeCodeFirst != null)
    property.loanTypeCodeFirst = data.loanTypeCodeFirst;
  if (data.loanTypeCodeSecond != null)
    property.loanTypeCodeSecond = data.loanTypeCodeSecond;
  if (data.loanTypeCodeThird != null)
    property.loanTypeCodeThird = data.loanTypeCodeThird;
  if (data.maturityDateFirst != null)
    property.maturityDateFirst = data.maturityDateFirst;
  if (data.mlsDaysOnMarket != null)
    property.mlsDaysOnMarket = data.mlsDaysOnMarket;
  if (data.mlsFailedDate != null)
    property.mlsFailedDate = data.mlsFailedDate;
  if (data.mlsLastSaleDate != null)
    property.mlsLastSaleDate = data.mlsLastSaleDate;
  if (data.mlsLastStatusDate != null)
    property.mlsLastStatusDate = data.mlsLastStatusDate;
  if (data.mlsListingDate != null)
    property.mlsListingDate = data.mlsListingDate;
  if (data.mlsListingPrice != null)
    property.mlsListingPrice = data.mlsListingPrice;
  if (data.mlsListingPricePerSquareFoot != null)
    property.mlsListingPricePerSquareFoot =
      data.mlsListingPricePerSquareFoot;
  if (data.mlsSoldPrice != null)
    property.mlsSoldPrice = data.mlsSoldPrice;
  if (data.mlsStatus != null) property.mlsStatus = data.mlsStatus;
  if (data.mlsTotalUpdates != null)
    property.mlsTotalUpdates = data.mlsTotalUpdates;
  if (data.mlsType != null) property.mlsType = data.mlsType;
  if (data.noticeType != null) property.noticeType = data.noticeType;
  if (data.openMortgageBalance != null)
    property.openMortgageBalance = data.openMortgageBalance;
  if (data.outOfStateAbsenteeOwner != null)
    property.outOfStateAbsenteeOwner = data.outOfStateAbsenteeOwner;
  if (data.reapi_loaded_at != null)
    property.reapi_loaded_at = data.reapi_loaded_at;

  // --- 4. JSONB FIELDS (Safe Defaults) ---
  property.auctionInfo = data.auctionInfo || {};
  property.currentMortgages = data.currentMortgages || [];
  property.foreclosureInfo = data.foreclosureInfo || [];
  property.mlsHistory = data.mlsHistory || [];
  property.mlsKeywords = data.mlsKeywords || {};
  property.mortgageHistory = data.mortgageHistory || [];
  property.neighborhood = data.neighborhood || {};
  property.schools = data.schools || [];
  // Map Demographics
  if (propertyDetailResponseData.demographics) {
    property.demographics = [
      MapToDemographicsModel(propertyDetailResponseData.demographics),
    ];
  }

  // Map Last Sale
  if (propertyDetailResponseData.lastSale) {
    property.lastSales = [
      MapToLastSaleModel(propertyDetailResponseData.lastSale),
    ];
  }

  // Map Linked Properties
  if (propertyDetailResponseData.linkedProperties) {
    property.linkedPropertyInfos = [
      MapToLinkedPropertiesModel(propertyDetailResponseData.linkedProperties),
    ];
  }

  // Map Lot Info
  if (propertyDetailResponseData.lotInfo) {
    property.lotInfos = [MapToLotInfoModel(propertyDetailResponseData.lotInfo)];
  }

  // Map Owner Info
  if (propertyDetailResponseData.ownerInfo) {
    property.ownerInfos = [
      MapToOwnerInfoModel(propertyDetailResponseData.ownerInfo),
    ];
  }

  // Map Property Info
  if (propertyDetailResponseData.propertyInfo) {
    property.propertyInfos = [
      MapToPropertyInfoModel(propertyDetailResponseData.propertyInfo),
    ];
  }

  // Map Tax Info
  if (propertyDetailResponseData.taxInfo) {
    property.taxInfos = [MapToTaxInfoModel(propertyDetailResponseData.taxInfo)];
  }

  // Map Sale History
  if (
    propertyDetailResponseData.saleHistory &&
    propertyDetailResponseData.saleHistory.length > 0
  ) {
    property.saleHistories = propertyDetailResponseData.saleHistory.map(
      (sale) => MapToSaleHistoryModel(sale),
    );
  }

  return property;
}

function MapToDemographicsModel(rawData: DemographicsDto): DemographicModel {
  const data = new DemographicModel();

  // Explicitly sending null for nullable columns if data is missing
  data.fmrEfficiency = rawData.fmrEfficiency ?? null;
  data.fmrFourBedroom = rawData.fmrFourBedroom ?? null;
  data.fmrOneBedroom = rawData.fmrOneBedroom ?? null;
  data.fmrThreeBedroom = rawData.fmrThreeBedroom ?? null;
  data.fmrTwoBedroom = rawData.fmrTwoBedroom ?? null;
  data.fmrYear = rawData.fmrYear ?? null;
  data.hudAreaCode = rawData.hudAreaCode ?? null;
  data.hudAreaName = rawData.hudAreaName ?? null;
  data.medianIncome = rawData.medianIncome ?? null;
  data.suggestedRent = rawData.suggestedRent ?? 'N/A';

  return data;
}

function MapToLastSaleModel(rawData: LastSaleDto): LastSaleModel {
  const data = new LastSaleModel();

  // 1. STRINGS & NUMBERS (Explicit Nulls)
  data.book = rawData.book ?? 'N/A';
  data.page = rawData.page ?? 'N/A';
  data.documentNumber = rawData.documentNumber ?? null;
  data.buyerNames = rawData.buyerNames ?? null;
  data.documentType = rawData.documentType ?? null;
  data.documentTypeCode = rawData.documentTypeCode ?? null;
  data.downPayment = rawData.downPayment ?? null;
  data.ltv = rawData.ltv ?? null;
  data.purchaseMethod = rawData.purchaseMethod ?? null;
  data.recordingDate = rawData.recordingDate ?? null;
  data.saleAmount = rawData.saleAmount ?? null;
  data.sellerNames = rawData.sellerNames ?? null;
  data.seqNo = rawData.seqNo ?? null;
  data.transactionType = rawData.transactionType ?? null;
  data.priorOwnerMonthsOwned = rawData.priorOwnerMonthsOwned ?? 0;

  // 2. BOOLEANS (Required Defaults)
  data.armsLength = !!rawData.armsLength;
  data.ownerIndividual = !!rawData.ownerIndividual;
  data.priorOwnerIndividual = !!rawData.priorOwnerIndividual;

  // 3. DATE (Safe Assignment)
  if (rawData.saleDate) {
    const parsedDate = new Date(rawData.saleDate);
    // Only assign if it's a real date, otherwise leave it for DB to handle (null)
    if (!isNaN(parsedDate.getTime())) {
      data.saleDate = parsedDate;
    }
  }

  return data;
}

function MapToLinkedPropertiesModel(
  rawData: LinkedPropertiesDto,
): LinkedPropertyInfoModel {
  const data = new LinkedPropertyInfoModel();

  // 1. ARRAY MAPPING (Safe Fallback)
  data.ids = rawData.ids || [];

  // 2. NULLABLE NUMERIC / STRING FIELDS
  // Using ?? null to protect nullable columns from undefined assignment
  data.purchasedLast12mos = rawData.purchasedLast12mos ?? 0;
  data.purchasedLast6mos = rawData.purchasedLast6mos ?? 0;
  data.totalEquity = rawData.totalEquity ?? null;
  data.totalMortgageBalance = rawData.totalMortgageBalance ?? null;
  data.totalOwned = rawData.totalOwned ?? null;
  data.totalValue = rawData.totalValue ?? null;

  return data;
}

function MapToLotInfoModel(rawData: LotInfoDto): LotInfoModel {
  const data = new LotInfoModel();

  // Using ?? null for all nullable fields to ensure explicit database values
  data.apn = rawData.apn ?? null;
  data.apnUnformatted = rawData.apnUnformatted ?? null;
  data.censusBlock = rawData.censusBlock ?? null;
  data.censusBlockGroup = rawData.censusBlockGroup ?? null;
  data.censusTract = rawData.censusTract ?? null;
  data.landUse = rawData.landUse ?? null;
  data.legalDescription = rawData.legalDescription ?? null;
  data.legalSection = rawData.legalSection ?? 'N/A';
  data.lotAcres = rawData.lotAcres ?? null;
  data.lotNumber = rawData.lotNumber ?? 'N/A';
  data.lotSquareFeet = rawData.lotSquareFeet ?? null;
  data.lotDepthFeet = rawData.lotDepthFeet ?? null;
  data.lotWidthFeet = rawData.lotWidthFeet ?? null;
  data.propertyClass = rawData.propertyClass ?? null;
  data.propertyUse = rawData.propertyUse ?? null;
  data.subdivision = rawData.subdivision ?? 'N/A';
  data.zoning = rawData.zoning ?? 'N/A';

  return data;
}

function MapToAddressModel(data: AddressDto): AddressModel {
  const address = new AddressModel();

  // Using ?? null for all fields to protect nullable database columns
  address.address = data.address ?? null;
  address.addressFormat = data.addressFormat ?? 'N/A';
  address.carrierRoute = data.carrierRoute ?? null;
  address.city = data.city ?? null;
  address.county = data.county ?? 'N/A';
  address.congressionalDistrict = data.congressionalDistrict ?? 'N/A';
  address.fips = data.fips ?? null;
  address.house = data.house ?? null;
  address.jurisdiction = data.jurisdiction ?? 'N/A';
  address.label = data.label ?? null;
  address.preDirection = data.preDirection ?? 'N/A';
  address.state = data.state ?? null;
  address.street = data.street ?? null;
  address.streetType = data.streetType ?? 'N/A';
  address.unit = data.unit ?? 'N/A';
  address.unitType = data.unitType ?? 'N/A';
  address.zip = data.zip ?? null;
  address.zip4 = data.zip4 ?? null;

  return address;
}

function MapToOwnerInfoModel(data: OwnerInfoDto): OwnerInfoModel {
  const ownerInfo = new OwnerInfoModel();

  // 1. BOOLEAN FIELDS (Protected with !!)
  ownerInfo.absenteeOwner = !!data.absenteeOwner;
  ownerInfo.corporateOwned = !!data.corporateOwned;
  ownerInfo.inStateAbsenteeOwner = !!data.inStateAbsenteeOwner;
  ownerInfo.outOfStateAbsenteeOwner = !!data.outOfStateAbsenteeOwner;
  ownerInfo.ownerOccupied = !!data.ownerOccupied;

  // 2. STRINGS & NUMBERS (Protected with ?? null)
  ownerInfo.companyName = data.companyName ?? 'N/A';
  ownerInfo.equity = data.equity ?? 0;
  ownerInfo.owner1FirstName = data.owner1FirstName ?? 'N/A';
  ownerInfo.owner1FullName = data.owner1FullName ?? null;
  ownerInfo.owner1LastName = data.owner1LastName ?? null;
  ownerInfo.owner1Type = data.owner1Type ?? null;
  ownerInfo.owner2FirstName = data.owner2FirstName ?? 'N/A';
  ownerInfo.owner2FullName = data.owner2FullName ?? 'N/A';
  ownerInfo.owner2LastName = data.owner2LastName ?? 'N/A';
  ownerInfo.owner2Type = data.owner2Type ?? null;
  ownerInfo.ownershipLength = data.ownershipLength ?? null;
  // Map mail address
  if (data.mailAddress) {
    ownerInfo.mailAddress = MapToAddressModel(data.mailAddress);
  }

  return ownerInfo;
}

function MapToPropertyInfoModel(rawData: PropertyInfoDto): PropertyInfoModel {
  const data = new PropertyInfoModel();

  // 1. BOOLEAN FIELDS (Forced true/false)
  data.airConditioningAvailable = !!rawData.airConditioningAvailable;
  data.attic = !!rawData.attic;
  data.breezeway = !!rawData.breezeway;
  data.carport = !!rawData.carport;
  data.deck = !!rawData.deck;
  data.featureBalcony = !!rawData.featureBalcony;
  data.fireplace = !!rawData.fireplace;
  data.patio = !!rawData.patio;
  data.pool = !!rawData.pool;
  data.rvParking = !!rawData.rvParking;
  data.safetyFireSprinklers = !!rawData.safetyFireSprinklers;
  data.taxExemptionHomeownerFlag = !!rawData.taxExemptionHomeownerFlag;

  // 2. STRINGS & NUMBERS (Explicit Nulls)
  data.airConditioningType = rawData.airConditioningType ?? 'N/A';
  data.basementFinishedPercent = rawData.basementFinishedPercent ?? 0;
  data.basementSquareFeet = rawData.basementSquareFeet ?? null;
  data.basementSquareFeetFinished = rawData.basementSquareFeetFinished ?? null;
  data.basementSquareFeetUnfinished =
    rawData.basementSquareFeetUnfinished ?? null;
  data.basementType = rawData.basementType ?? null;
  data.bathrooms = rawData.bathrooms ? Number.parseInt(rawData.bathrooms as any) : 0;
  data.bedrooms = rawData.bedrooms ? Number.parseInt(rawData.bedrooms as any) : 0;
  data.buildingCondition = rawData.buildingCondition ?? 'N/A';
  data.buildingSquareFeet = rawData.buildingSquareFeet ?? null;
  data.buildingsCount = rawData.buildingsCount ?? null;
  data.construction = rawData.construction ?? 'N/A';
  data.deckArea = rawData.deckArea ?? null;
  data.fireplaces = rawData.fireplaces ? Number.parseInt(rawData.fireplaces as any) : 0;
  data.garageSquareFeet = rawData.garageSquareFeet ?? null;
  data.garageType = rawData.garageType ?? 'N/A';
  data.heatingFuelType = rawData.heatingFuelType ?? 'N/A';
  data.heatingType = rawData.heatingType ?? 'N/A';
  data.hoa = rawData.hoa ?? 'N/A';
  data.interiorStructure = rawData.interiorStructure ?? 'N/A';
  data.latitude = rawData.latitude ?? null;
  data.livingSquareFeet = rawData.livingSquareFeet ?? null;
  data.longitude = rawData.longitude ?? null;
  data.lotSquareFeet = rawData.lotSquareFeet ?? null;
  data.parcelAccountNumber = rawData.parcelAccountNumber ?? 'N/A';
  data.parkingSpaces = rawData.parkingSpaces ?? null;
  data.partialBathrooms = rawData.partialBathrooms ?? null;
  data.patioArea = rawData.patioArea ?? null;
  data.plumbingFixturesCount = rawData.plumbingFixturesCount ?? null;
  data.poolArea = rawData.poolArea ?? null;
  data.porchArea = rawData.porchArea ?? 'N/A';
  data.porchType = rawData.porchType ?? 'N/A';
  data.pricePerSquareFoot = rawData.pricePerSquareFoot ?? null;
  data.propertyUse = rawData.propertyUse ?? null;
  data.propertyUseCode = rawData.propertyUseCode ?? null;
  data.roofConstruction = rawData.roofConstruction ?? 'N/A';
  data.roofMaterial = rawData.roofMaterial ?? 'N/A';
  data.roomsCount = rawData.roomsCount ?? null;
  data.stories = rawData.stories ?? null;
  data.unitsCount = rawData.unitsCount ?? null;
  data.utilitiesSewageUsage = rawData.utilitiesSewageUsage ?? 'N/A';
  data.utilitiesWaterSource = rawData.utilitiesWaterSource ?? 'N/A';
  data.yearBuilt = rawData.yearBuilt ?? 0;

  // Map property address
  if (rawData.address) {
    data.address = MapToAddressModel(rawData.address);
  }

  return data;
}

function MapToTaxInfoModel(data: TaxInfoDto): TaxInfoModel {
  const taxInfo = new TaxInfoModel();

  // Using ?? null to ensure nullable database columns are explicitly set
  taxInfo.assessedImprovementValue = data.assessedImprovementValue ?? null;
  taxInfo.assessedLandValue = data.assessedLandValue ?? null;
  taxInfo.assessedValue = data.assessedValue ?? null;
  taxInfo.assessmentYear = data.assessmentYear ?? null;
  taxInfo.marketImprovementValue = data.marketImprovementValue ?? null;
  taxInfo.marketLandValue = data.marketLandValue ?? null;
  taxInfo.marketValue = data.marketValue ?? null;
  taxInfo.taxAmount = data.taxAmount ?? null;
  taxInfo.taxDelinquentYear = data.taxDelinquentYear ?? 0;
  taxInfo.year = data.year ?? null;

  // Handling the specific "if" check you had for estimatedValue
  taxInfo.estimatedValue = data.estimatedValue ?? 0;

  // Mapping the ID reference
  taxInfo.realEstatePropertyId = data.propertyId;

  return taxInfo;
}

function MapToSaleHistoryModel(rawData: SaleHistoryDto): SaleHistoryModel {
  const data = new SaleHistoryModel();

  // 1. STRINGS & NUMBERS (Explicit Nulls)
  data.book = rawData.book ?? 'N/A';
  data.page = rawData.page ?? 'N/A';
  data.documentNumber = rawData.documentNumber ?? null;
  data.buyerNames = rawData.buyerNames ?? null;
  data.documentType = rawData.documentType ?? null;
  data.documentTypeCode = rawData.documentTypeCode ?? null;
  data.downPayment = rawData.downPayment ?? null;
  data.ltv = rawData.ltv ?? null;
  data.purchaseMethod = rawData.purchaseMethod ?? null;
  data.saleAmount = rawData.saleAmount ?? null;
  data.sellerNames = rawData.sellerNames ?? null;
  data.seqNo = rawData.seqNo ?? null;
  data.transactionType = rawData.transactionType ?? null;

  // 2. BOOLEANS (Forced true/false)
  data.armsLength = !!rawData.armsLength;
  data.ownerIndividual = !!rawData.ownerIndividual;

  // 3. DATES (Safe Assignment)
  if (rawData.recordingDate) {
    const rDate = new Date(rawData.recordingDate);
    if (!isNaN(rDate.getTime())) {
      data.recordingDate = rDate;
    }
  }

  if (rawData.saleDate) {
    const sDate = new Date(rawData.saleDate);
    if (!isNaN(sDate.getTime())) {
      data.saleDate = sDate;
    }
  }

  return data;
}

export function MapToListPropertyModel(
  rawDatas: PropertyDetailResponse[],
): PropertyModel[] {
  return rawDatas.map((rawData) => MapToPropertyModel(rawData));
}
