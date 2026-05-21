import { ApiProperty } from '@nestjs/swagger';
import { ListingResponse } from '../base/base.response';

export class AutoCompleteResponse {
  @ApiProperty({ example: '205231116' })
  id: string;

  @ApiProperty({ example: '2100 W New Hope Rd, Rogers, AR, 72758' })
  address: string;

  @ApiProperty({ example: '2100' })
  house: string;

  @ApiProperty({ example: 'W New Hope Rd' })
  street: string;

  @ApiProperty({ example: 'Rogers' })
  city: string;

  @ApiProperty({ example: 'AR' })
  state: string;

  @ApiProperty({ example: '05' })
  stateId: string;

  @ApiProperty({ example: '72758' })
  zip: string;

  @ApiProperty({ example: 'Benton County' })
  county: string;

  @ApiProperty({ example: '007' })
  countyId: string;

  @ApiProperty({ example: '05007' })
  fips: string;

  @ApiProperty({
    example: 'A',
    description: 'Search type code (e.g., A = Address)',
  })
  searchType: string;

  @ApiProperty({ example: '02-20841-000' })
  apn: string;

  @ApiProperty({ example: 36.310572 })
  latitude: number;

  @ApiProperty({ example: -94.149782 })
  longitude: number;

  @ApiProperty({ example: 'POINT(-94.149782 36.310572)' })
  location: string;

  @ApiProperty({ example: '2100 W New Hope Rd, Rogers, AR, 72758' })
  title: string;
}

export class PropertySearchResponse {}

export class AddressDto {
  @ApiProperty({ example: '1911 Highway 5 N' })
  address: string;

  @ApiProperty({ example: 'S' })
  addressFormat?: string | null;

  @ApiProperty({ example: 'R027' })
  carrierRoute: string;

  @ApiProperty({ example: 'Benton' })
  city: string;

  @ApiProperty({ example: 'Saline County' })
  county?: string | null;

  @ApiProperty({ example: '02' })
  congressionalDistrict?: string | null;

  @ApiProperty({ example: '05125' })
  fips: string;

  @ApiProperty({ example: '1911' })
  house: string;

  @ApiProperty({ example: 'Saline County' })
  jurisdiction?: string | null;

  @ApiProperty({ example: '1911 Highway 5 N, Benton, AR 72019' })
  label: string;

  @ApiProperty({ example: null })
  preDirection?: string | null;

  @ApiProperty({ example: 'AR' })
  state: string;

  @ApiProperty({ example: 'Highway 5' })
  street: string;

  @ApiProperty({ example: null })
  streetType?: string | null;

  @ApiProperty({ example: null })
  unit?: string | null;

  @ApiProperty({ example: null })
  unitType?: string | null;

  @ApiProperty({ example: '72019' })
  zip: string;

  @ApiProperty({ example: '9022' })
  zip4: string;
}

export class DemographicsDto {
  @ApiProperty({ example: '810' })
  fmrEfficiency: string;

  @ApiProperty({ example: '1500' })
  fmrFourBedroom: string;

  @ApiProperty({ example: '820' })
  fmrOneBedroom: string;

  @ApiProperty({ example: '1250' })
  fmrThreeBedroom: string;

  @ApiProperty({ example: '940' })
  fmrTwoBedroom: string;

  @ApiProperty({ example: '2023' })
  fmrYear: string;

  @ApiProperty({ example: 'METRO30780M30780' })
  hudAreaCode: string;

  @ApiProperty({
    example: 'Little Rock-North Little Rock-Conway, AR HUD Metro FMR Area',
  })
  hudAreaName: string;

  @ApiProperty({ example: '76810' })
  medianIncome: string;

  @ApiProperty({ example: null })
  suggestedRent?: string | null;
}

export class LastSaleDto {
  @ApiProperty({ example: null })
  book?: string | null;

  @ApiProperty({ example: null })
  page?: string | null;

  @ApiProperty({ example: '2023-020887' })
  documentNumber: string;

  @ApiProperty({ example: true })
  armsLength: boolean;

  @ApiProperty({ example: 'First Service Bank' })
  buyerNames: string;

  @ApiProperty({ example: 'Warranty Deed' })
  documentType: string;

  @ApiProperty({ example: 'DTWD' })
  documentTypeCode: string;

  @ApiProperty({ example: 425000 })
  downPayment: number;

  @ApiProperty({ example: 100 })
  ltv: number;

  @ApiProperty({ example: false })
  ownerIndividual: boolean;

  @ApiProperty({ example: null })
  priorOwnerIndividual: boolean | null;

  @ApiProperty({ example: null })
  priorOwnerMonthsOwned: number | null;

  @ApiProperty({ example: 'Cash Purchase' })
  purchaseMethod: string;

  @ApiProperty({ example: '2023-11-28' })
  recordingDate: string;

  @ApiProperty({ example: 425000 })
  saleAmount: number;

  @ApiProperty({ example: '2023-11-27T00:00:00.000Z' })
  saleDate: string;

  @ApiProperty({ example: 'Northern Properties Inc' })
  sellerNames: string;

  @ApiProperty({ example: 1 })
  seqNo: number;

  @ApiProperty({ example: "Non-Residential Arm's Length Transactions" })
  transactionType: string;
}

export class LinkedPropertiesDto {
  @ApiProperty({
    example: ['186420508', '202318988', '188006601'],
    type: [String],
  })
  ids: string[];

  @ApiProperty({ example: 1 })
  purchasedLast12mos: number;

  @ApiProperty({ example: 1 })
  purchasedLast6mos: number;

  @ApiProperty({ example: '45725' })
  totalEquity: string;

  @ApiProperty({ example: '573108' })
  totalMortgageBalance: string;

  @ApiProperty({ example: '3' })
  totalOwned: string;

  @ApiProperty({ example: '118515' })
  totalValue: string;
}

export class LotInfoDto {
  @ApiProperty({ example: '805-04861-000' })
  apn: string;

  @ApiProperty({ example: '80504861000' })
  apnUnformatted: string;

  @ApiProperty({ example: '2023' })
  censusBlock: string;

  @ApiProperty({ example: '3' })
  censusBlockGroup: string;

  @ApiProperty({ example: '010511' })
  censusTract: string;

  @ApiProperty({ example: 'Commercial' })
  landUse: string;

  @ApiProperty({ example: 'PT NENE 2023-020887' })
  legalDescription: string;

  @ApiProperty({ example: null })
  legalSection?: string | null;

  @ApiProperty({ example: '0.27' })
  lotAcres: string;

  @ApiProperty({ example: null })
  lotNumber?: string | null;

  @ApiProperty({ example: 11761 })
  lotSquareFeet: number;

  @ApiProperty({ example: 43.7 })
  lotDepthFeet: number;

  @ApiProperty({ example: 27.5 })
  lotWidthFeet: number;

  @ApiProperty({
    example: 'The general use for the property is for commercial purposes',
  })
  propertyClass: string;

  @ApiProperty({ example: 'Office Bldg (General)' })
  propertyUse: string;

  @ApiProperty({ example: null })
  subdivision?: string | null;

  @ApiProperty({ example: null })
  zoning?: string | null;
}

export class OwnerInfoDto {
  @ApiProperty({ example: true })
  absenteeOwner: boolean;

  @ApiProperty({ example: null })
  companyName?: string | null;

  @ApiProperty({ example: false })
  corporateOwned: boolean;

  @ApiProperty({ example: null })
  equity: number | null;

  @ApiProperty({ example: true })
  inStateAbsenteeOwner: boolean;

  @ApiProperty({ type: AddressDto })
  mailAddress: AddressDto;

  @ApiProperty({ example: false })
  outOfStateAbsenteeOwner: boolean;

  @ApiProperty({ example: null })
  owner1FirstName?: string | null;

  @ApiProperty({ example: 'First Service Bank' })
  owner1FullName: string;

  @ApiProperty({ example: 'First Service Bank' })
  owner1LastName: string;

  @ApiProperty({ example: 'Individual' })
  owner1Type: string;

  @ApiProperty({ example: null })
  owner2FirstName?: string | null;

  @ApiProperty({ example: null })
  owner2FullName?: string | null;

  @ApiProperty({ example: null })
  owner2LastName?: string | null;

  @ApiProperty({ example: 'Other' })
  owner2Type: string;

  @ApiProperty({ example: false })
  ownerOccupied: boolean;

  @ApiProperty({ example: 24 })
  ownershipLength: number;
}

export class PropertyInfoDto {
  @ApiProperty({ type: AddressDto })
  address: AddressDto;

  @ApiProperty({ example: false })
  airConditioningAvailable: boolean;

  @ApiProperty({ example: null })
  airConditioningType?: string | null;

  @ApiProperty({ example: false })
  attic: boolean;

  @ApiProperty({ example: null })
  basementFinishedPercent: number | null;

  @ApiProperty({ example: 0 })
  basementSquareFeet: number;

  @ApiProperty({ example: 0 })
  basementSquareFeetFinished: number;

  @ApiProperty({ example: 0 })
  basementSquareFeetUnfinished: number;

  @ApiProperty({ example: 'NO BASEMENT' })
  basementType: string;

  @ApiProperty({ example: null })
  bathrooms: number | null;

  @ApiProperty({ example: null })
  bedrooms: number | null;

  @ApiProperty({ example: false })
  breezeway: boolean;

  @ApiProperty({ example: null })
  buildingCondition?: string | null;

  @ApiProperty({ example: 1056 })
  buildingSquareFeet: number;

  @ApiProperty({ example: 0 })
  buildingsCount: number;

  @ApiProperty({ example: false })
  carport: boolean;

  @ApiProperty({ example: null })
  construction?: string | null;

  @ApiProperty({ example: false })
  deck: boolean;

  @ApiProperty({ example: 0 })
  deckArea: number;

  @ApiProperty({ example: false })
  featureBalcony: boolean;

  @ApiProperty({ example: false })
  fireplace: boolean;

  @ApiProperty({ example: null })
  fireplaces: number | null;

  @ApiProperty({ example: 0 })
  garageSquareFeet: number;

  @ApiProperty({ example: null })
  garageType?: string | null;

  @ApiProperty({ example: null })
  heatingFuelType?: string | null;

  @ApiProperty({ example: null })
  heatingType?: string | null;

  @ApiProperty({ example: null })
  hoa?: string | null;

  @ApiProperty({ example: null })
  interiorStructure?: string | null;

  @ApiProperty({ example: 34.61130993958546 })
  latitude: number;

  @ApiProperty({ example: 1056 })
  livingSquareFeet: number;

  @ApiProperty({ example: -92.53479997668565 })
  longitude: number;

  @ApiProperty({ example: 11761 })
  lotSquareFeet: number;

  @ApiProperty({ example: null })
  parcelAccountNumber?: string | null;

  @ApiProperty({ example: 0 })
  parkingSpaces: number;

  @ApiProperty({ example: 0 })
  partialBathrooms: number;

  @ApiProperty({ example: false })
  patio: boolean;

  @ApiProperty({ example: '0' })
  patioArea: string;

  @ApiProperty({ example: 0 })
  plumbingFixturesCount: number;

  @ApiProperty({ example: false })
  pool: boolean;

  @ApiProperty({ example: 0 })
  poolArea: number;

  @ApiProperty({ example: null })
  porchArea?: string | null;

  @ApiProperty({ example: null })
  porchType?: string | null;

  @ApiProperty({ example: 402 })
  pricePerSquareFoot: number;

  @ApiProperty({ example: 'Office Building' })
  propertyUse: string;

  @ApiProperty({ example: 169 })
  propertyUseCode: number;

  @ApiProperty({ example: null })
  roofConstruction?: string | null;

  @ApiProperty({ example: null })
  roofMaterial?: string | null;

  @ApiProperty({ example: 0 })
  roomsCount: number;

  @ApiProperty({ example: false })
  rvParking: boolean;

  @ApiProperty({ example: false })
  safetyFireSprinklers: boolean;

  @ApiProperty({ example: 1 })
  stories: number;

  @ApiProperty({ example: false })
  taxExemptionHomeownerFlag: boolean;

  @ApiProperty({ example: 0 })
  unitsCount: number;

  @ApiProperty({ example: null })
  utilitiesSewageUsage?: string | null;

  @ApiProperty({ example: null })
  utilitiesWaterSource?: string | null;

  @ApiProperty({ example: null })
  yearBuilt: number | null;
}

export class SaleHistoryDto {
  @ApiProperty({ example: null })
  book?: string | null;

  @ApiProperty({ example: null })
  page?: string | null;

  @ApiProperty({ example: '2023-020887' })
  documentNumber: string;

  @ApiProperty({ example: true })
  armsLength: boolean;

  @ApiProperty({ example: 'First Service Bank' })
  buyerNames: string;

  @ApiProperty({ example: 'Warranty Deed' })
  documentType: string;

  @ApiProperty({ example: 'DTWD' })
  documentTypeCode: string;

  @ApiProperty({ example: 425000 })
  downPayment: number;

  @ApiProperty({ example: 100 })
  ltv: number;

  @ApiProperty({ example: false })
  ownerIndividual: boolean;

  @ApiProperty({ example: 'Cash Purchase' })
  purchaseMethod: string;

  @ApiProperty({ example: '2023-11-28T00:00:00.000Z' })
  recordingDate: string;

  @ApiProperty({ example: 425000 })
  saleAmount: number;

  @ApiProperty({ example: '2023-11-27T00:00:00.000Z' })
  saleDate: string;

  @ApiProperty({ example: 'Northern Properties Inc' })
  sellerNames: string;

  @ApiProperty({ example: 1 })
  seqNo: number;

  @ApiProperty({ example: "Non-Residential Arm's Length Transactions" })
  transactionType: string;
}

export class TaxInfoDto {
  @ApiProperty({ example: 8428 })
  assessedImprovementValue: number;

  @ApiProperty({ example: 10800 })
  assessedLandValue: number;

  @ApiProperty({ example: 19228 })
  assessedValue: number;

  @ApiProperty({ example: 2025 })
  assessmentYear: number;

  @ApiProperty({ example: null })
  estimatedValue: number | null;

  @ApiProperty({ example: 42140 })
  marketImprovementValue: number;

  @ApiProperty({ example: 54000 })
  marketLandValue: number;

  @ApiProperty({ example: 96140 })
  marketValue: number;

  @ApiProperty({ example: 202318988 })
  propertyId: number;

  @ApiProperty({ example: '1040.23' })
  taxAmount: string;

  @ApiProperty({ example: null })
  taxDelinquentYear: number | null;

  @ApiProperty({ example: 2024 })
  year: number;
}

export class PropertyDetailResponse {
  @ApiProperty({ example: 202318988 })
  id: number;

  @ApiProperty({ example: false })
  MFH2to4: boolean;

  @ApiProperty({ example: false })
  MFH5plus: boolean;

  @ApiProperty({ example: true })
  absenteeOwner: boolean;

  @ApiProperty({ example: null })
  adjustableRate?: string | null;

  @ApiProperty({ example: null })
  assumable: boolean | null;

  @ApiProperty({ example: false })
  auction: boolean;

  @ApiProperty({ example: null })
  equity: number | null;

  @ApiProperty({ example: null })
  bankOwned: boolean | null;

  @ApiProperty({ example: true })
  cashBuyer: boolean;

  @ApiProperty({ example: false })
  cashSale: boolean;

  @ApiProperty({ example: false })
  corporateOwned: boolean;

  @ApiProperty({ example: false })
  death: boolean;

  @ApiProperty({ example: false })
  deathTransfer: boolean;

  @ApiProperty({ example: false })
  deedInLieu: boolean;

  @ApiProperty({ example: 100 })
  equityPercent: number;

  @ApiProperty({ example: 19228 })
  estimatedEquity: number;

  @ApiProperty({ example: '0' })
  estimatedMortgageBalance: string;

  @ApiProperty({ example: '0' })
  estimatedMortgagePayment: string;

  @ApiProperty({ example: 19228 })
  estimatedValue: number;

  @ApiProperty({ example: true })
  floodZone: boolean;

  @ApiProperty({ example: 'AREA OF MINIMAL FLOOD HAZARD' })
  floodZoneDescription: string;

  @ApiProperty({ example: 'X' })
  floodZoneType: string;

  @ApiProperty({ example: true })
  freeClear: boolean;

  @ApiProperty({ example: true })
  highEquity: boolean;

  @ApiProperty({ example: true })
  inStateAbsenteeOwner: boolean;

  @ApiProperty({ example: false })
  inherited: boolean;

  @ApiProperty({ example: true })
  investorBuyer: boolean;

  @ApiProperty({ example: false })
  judgment: boolean;

  @ApiProperty({ example: '2023-11-28' })
  lastSaleDate: string;

  @ApiProperty({ example: '425000' })
  lastSalePrice: string;

  @ApiProperty({ example: '2025-10-22 00:00:00 UTC' })
  lastUpdateDate: string;

  @ApiProperty({ example: false })
  lien: boolean;

  @ApiProperty({ example: null })
  loanTypeCodeFirst?: string | null;

  @ApiProperty({ example: null })
  loanTypeCodeSecond?: string | null;

  @ApiProperty({ example: null })
  loanTypeCodeThird?: string | null;

  @ApiProperty({ example: null })
  maturityDateFirst?: string | null;

  @ApiProperty({ example: false })
  mlsActive: boolean;

  @ApiProperty({ example: false })
  mlsCancelled: boolean;

  @ApiProperty({ example: null })
  mlsDaysOnMarket: number | null;

  @ApiProperty({ example: false })
  mlsFailed: boolean;

  @ApiProperty({ example: null })
  mlsFailedDate?: string | null;

  @ApiProperty({ example: false })
  mlsHasPhotos: boolean;

  @ApiProperty({ example: null })
  mlsLastSaleDate?: string | null;

  @ApiProperty({ example: null })
  mlsLastStatusDate?: string | null;

  @ApiProperty({ example: null })
  mlsListingDate?: string | null;

  @ApiProperty({ example: null })
  mlsListingPrice: number | null;

  @ApiProperty({ example: null })
  mlsListingPricePerSquareFoot: number | null;

  @ApiProperty({ example: false })
  mlsPending: boolean;

  @ApiProperty({ example: false })
  mlsSold: boolean;

  @ApiProperty({ example: null })
  mlsSoldPrice: number | null;

  @ApiProperty({ example: null })
  mlsStatus?: string | null;

  @ApiProperty({ example: null })
  mlsTotalUpdates: number | null;

  @ApiProperty({ example: null })
  mlsType?: string | null;

  @ApiProperty({ example: false })
  mobileHome: boolean;

  @ApiProperty({ example: null })
  noticeType?: string | null;

  @ApiProperty({ example: 0 })
  openMortgageBalance: number;

  @ApiProperty({ example: false })
  outOfStateAbsenteeOwner: boolean;

  @ApiProperty({ example: false })
  ownerOccupied: boolean;

  @ApiProperty({ example: false })
  preForeclosure: boolean;

  @ApiProperty({ example: null })
  privateLender: boolean | null;

  @ApiProperty({ example: 'OTHER' })
  propertyType: string;

  @ApiProperty({ example: false })
  quitClaim: boolean;

  @ApiProperty({ example: null })
  reapi_loaded_at?: string | null;

  @ApiProperty({ example: false })
  sheriffsDeed: boolean;

  @ApiProperty({ example: false })
  spousalDeath: boolean;

  @ApiProperty({ example: false })
  taxLien: boolean;

  @ApiProperty({ example: false })
  trusteeSale: boolean;

  @ApiProperty({ example: false })
  vacant: boolean;

  @ApiProperty({ example: false })
  warrantyDeed: boolean;

  @ApiProperty({ type: Object, example: {} })
  auctionInfo: Record<string, any>;

  @ApiProperty({ type: [Object], example: [] })
  currentMortgages: any[];

  @ApiProperty({ type: DemographicsDto })
  demographics: DemographicsDto;

  @ApiProperty({ type: [Object], example: [] })
  foreclosureInfo: any[];

  @ApiProperty({ type: LastSaleDto })
  lastSale: LastSaleDto;

  @ApiProperty({ type: LinkedPropertiesDto })
  linkedProperties: LinkedPropertiesDto;

  @ApiProperty({ type: LotInfoDto })
  lotInfo: LotInfoDto;

  @ApiProperty({ type: [Object], example: [] })
  mlsHistory: any[];

  @ApiProperty({ type: Object, example: {} })
  mlsKeywords: Record<string, any>;

  @ApiProperty({ type: [Object], example: [] })
  mortgageHistory: any[];

  @ApiProperty({ type: Object, example: {} })
  neighborhood: Record<string, any>;

  @ApiProperty({ type: OwnerInfoDto })
  ownerInfo: OwnerInfoDto;

  @ApiProperty({ type: PropertyInfoDto })
  propertyInfo: PropertyInfoDto;

  @ApiProperty({ type: [SaleHistoryDto] })
  saleHistory: SaleHistoryDto[];

  @ApiProperty({ type: [Object], example: [] })
  schools: any[];

  @ApiProperty({ type: TaxInfoDto })
  taxInfo: TaxInfoDto;
}

export class PropertySearchApiAddressDto {
  @ApiProperty()
  address: string;

  @ApiProperty()
  city: string;

  @ApiProperty()
  county: string;

  @ApiProperty()
  fips: string;

  @ApiProperty()
  state: string;

  @ApiProperty()
  street: string;

  @ApiProperty()
  zip: string;
}

export class PropertySearchApiMailAddressDto {
  @ApiProperty()
  address: string;

  @ApiProperty()
  city: string;

  @ApiProperty()
  state: string;

  @ApiProperty()
  street: string;

  @ApiProperty()
  zip: string;
}

export class PropertySearchApiDataDto {
  @ApiProperty()
  absenteeOwner: string;

  @ApiProperty({ type: PropertySearchApiAddressDto })
  address: PropertySearchApiAddressDto;

  @ApiProperty()
  adjustableRate: string;

  @ApiProperty()
  airConditioningAvailable: string;

  @ApiProperty()
  apn: string;

  @ApiProperty()
  assessedImprovementValue: string;

  @ApiProperty()
  assessedLandValue: string;

  @ApiProperty()
  assessedValue: string;

  @ApiProperty()
  assumable: string;

  @ApiProperty()
  auction: string;

  @ApiProperty()
  auctionDate: string;

  @ApiProperty()
  basement: string;

  @ApiProperty()
  bathrooms: string;

  @ApiProperty()
  bedrooms: string;

  @ApiProperty()
  cashBuyer: string;

  @ApiProperty()
  companyName: string;

  @ApiProperty()
  corporateOwned: string;

  @ApiProperty()
  death: string;

  @ApiProperty()
  deck: string;

  @ApiProperty()
  deckArea: string;

  @ApiProperty()
  documentType: string;

  @ApiProperty()
  documentTypeCode: string;

  @ApiProperty()
  equity: string;

  @ApiProperty()
  equityPercent: string;

  @ApiProperty()
  estimatedEquity: string;

  @ApiProperty()
  estimatedMortgagePayment: string;

  @ApiProperty()
  estimatedValue: string;

  @ApiProperty()
  firstMortgagePercent: string;

  @ApiProperty()
  floodZone: string;

  @ApiProperty()
  foreclosure: string;

  @ApiProperty()
  forSale: string;

  @ApiProperty()
  freeClear: string;

  @ApiProperty()
  garage: string;

  @ApiProperty()
  highEquity: string;

  @ApiProperty()
  hoa: string;

  @ApiProperty()
  id: string;

  @ApiProperty()
  improvementValuePercent: string;

  @ApiProperty()
  inherited: string;

  @ApiProperty()
  inStateAbsenteeOwner: string;

  @ApiProperty()
  investorBuyer: string;

  @ApiProperty()
  judgment: string;

  @ApiProperty()
  landUse: string;

  @ApiProperty()
  lastMortgage1Amount: string;

  @ApiProperty()
  lastSaleAmount: string;

  @ApiProperty()
  lastSaleArmsLength: string;

  @ApiProperty()
  lastSaleDate: string;

  @ApiProperty()
  lastUpdateDate: string;

  @ApiProperty()
  latestArmsLengthSaleAmount: string;

  @ApiProperty()
  latestArmsLengthSaleDate: string;

  @ApiProperty()
  latitude: string;

  @ApiProperty()
  lenderName: string;

  @ApiProperty()
  listingAmount: string;

  @ApiProperty()
  listingPriceToValuePercent: string;

  @ApiProperty()
  longitude: string;

  @ApiProperty()
  lotSquareFeet: string;

  @ApiProperty({ type: PropertySearchApiMailAddressDto })
  mailAddress: PropertySearchApiMailAddressDto;

  @ApiProperty()
  medianIncome: string;

  @ApiProperty()
  MFH2to4: string;

  @ApiProperty()
  MFH5plus: string;

  @ApiProperty()
  mlsActive: string;

  @ApiProperty()
  mlsCancelled: string;

  @ApiProperty()
  mlsFailed: string;

  @ApiProperty()
  mlsHasPhotos: string;

  @ApiProperty()
  mlsLastSaleDate: string;

  @ApiProperty()
  mlsListingPrice: string;

  @ApiProperty()
  mlsPending: string;

  @ApiProperty()
  mlsSold: string;

  @ApiProperty()
  negativeEquity: string;

  @ApiProperty()
  openMortgageBalance: string;

  @ApiProperty()
  openMortgagePercent: string;

  @ApiProperty()
  outOfStateAbsenteeOwner: string;

  @ApiProperty()
  owner1LastName: string;

  @ApiProperty()
  ownerOccupied: string;

  @ApiProperty()
  patio: string;

  @ApiProperty()
  patioArea: string;

  @ApiProperty()
  pool: string;

  @ApiProperty()
  poolArea: string;

  @ApiProperty()
  preForeclosure: string;

  @ApiProperty()
  pricePerSquareFoot: string;

  @ApiProperty()
  priceReduced: string;

  @ApiProperty()
  priorArmsLengthSaleAmount: string;

  @ApiProperty()
  priorOwner: string;

  @ApiProperty()
  priorOwnerAddress: string;

  @ApiProperty()
  priorSaleAmount: string;

  @ApiProperty()
  priorSaleDate: string;

  @ApiProperty()
  privateLender: string;

  @ApiProperty()
  propertyId: string;

  @ApiProperty()
  propertyType: string;

  @ApiProperty()
  propertyUse: string;

  @ApiProperty()
  propertyUseCode: string;

  @ApiProperty()
  recordingDate: string;

  @ApiProperty()
  rentAmount: string;

  @ApiProperty()
  reo: string;

  @ApiProperty()
  roofConstruction: string;

  @ApiProperty()
  roofMaterial: string;

  @ApiProperty()
  roomsCount: string;

  @ApiProperty()
  secondMortgagePercent: string;

  @ApiProperty()
  squareFeet: string;

  @ApiProperty()
  stories: string;

  @ApiProperty()
  taxLien: string;

  @ApiProperty()
  thirdMortgagePercent: string;

  @ApiProperty()
  unitsCount: string;

  @ApiProperty()
  vacant: string;

  @ApiProperty()
  yearBuilt: string;

  @ApiProperty()
  yearsOwned: string;
}

export class PropertySearchApiWithParamsResponseDto {
  //EVEN THO THE PROPERTY SEARCH API SENDS THESE WE'RE NOT GONNA ASSUME THEY ARE HERE
  //BECAUSE WE DONT NEED IT IN THE RESPONSE OF COMPARABLE PROPERTY LISTING API EITHER
  // @ApiProperty()
  // live: string;

  // @ApiProperty()
  // input: string;

  @ApiProperty({ type: [PropertySearchApiDataDto] })
  data: PropertySearchApiDataDto[];

  @ApiProperty()
  resultCount: string;

  @ApiProperty()
  resultIndex: string;

  @ApiProperty()
  recordCount: string;

  //SAME WITH THESE THEY DO EXIST IN THE RESPONSE OF REALESTATE PROPERTYSEARCH API
  //BUT WE ARE GONNA ASSUME THESE ARE NOT HERE/
  // @ApiProperty()
  // statusCode: string;

  // @ApiProperty()
  // statusMessage: string;

  // @ApiProperty()
  // requestExecutionTimeMS: string;
}
