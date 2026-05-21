import {
  ApiExtraModels,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import {
  DocumentDataBlockDto,
  FieldReferenceDto,
  PropertyWebDataMap,
  TaggedScalarDto,
  TaggedStringListBlockDto,
} from './dtos/property-view-tagged.dto';
import { ReportStatusEnum } from '../property-report/entities/property-report.entity';
import { ConflictsResult } from 'src/helpers/web-data-conflict.helper';
import { IsOptional } from 'class-validator';
import { ParcelBoundaryMapDetailsDto } from 'src/dtos/parcel-boundary-map.dto';
import { ExternalInfoStatusEnum } from './entities/property-external-info.entity';

export class LocationCountResponse {
  @ApiProperty()
  location: string;

  @ApiProperty()
  count: number;
}

export class PropertyTypesListResponse {
  @ApiProperty({
    type: [String],
    description: 'Canonical display values (title case, e.g. Office Property)',
  })
  propertyTypes: string[];
}

export class PropertyReportResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  propertyId: number;

  @ApiProperty()
  htmlContent: string;

  @ApiProperty()
  version: number;

  @ApiProperty()
  isCustom: boolean;

  @ApiProperty()
  apn: string;

  @ApiProperty()
  address: string;

  @ApiProperty()
  state: string;

  @ApiProperty()
  zip: string;

  @ApiProperty()
  county: string;

  @ApiProperty()
  status: ReportStatusEnum;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

@ApiExtraModels(TaggedScalarDto)
export class BasicInfoResponse {
  @ApiProperty({ type: TaggedScalarDto })
  propertyType: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  parcelId: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  owner: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  occupancy: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  siteArea: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  buildingArea: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  yearBuilt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  liens: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  judgments: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  currentMlsStatus: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  longitude: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  latitude: TaggedScalarDto;
}

export class LastTransactionDetailsResponse {
  @ApiProperty({ type: TaggedScalarDto })
  date: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  transactionType: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  price: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  pricePerSf: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  seller: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  buyer: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  instrument: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  source: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  purchaseMethod: TaggedScalarDto;
}

export class LocationResponse {
  @ApiProperty({ type: TaggedScalarDto })
  address: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  city: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  state: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  county: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  censusTract: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  censusBlock: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  legalDescription: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  nearbyLandmarks: TaggedScalarDto;
}

export class LotInformationResponse {
  @ApiProperty({ type: TaggedScalarDto })
  lotWidth: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  lotDepth: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  frontage: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  elevation: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  floodplain: TaggedScalarDto;
}

export class ZoningInformationResponse {
  @ApiProperty({ type: TaggedScalarDto })
  zoningDistrict: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  landUse: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  propertyUse: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  frontSetback: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  parking: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  propertyClass: TaggedScalarDto;
}

export class AssessmentAndTaxInformationResponse {
  @ApiProperty({ type: TaggedScalarDto })
  assessmentYear: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  landValue: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  buildingValue: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  totalAssessed: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  marketValue: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  taxesDue: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  taxYear: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  marketLandValue: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  marketImprovementValue: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  taxableLandValue?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  taxableBuildingValue?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  taxableTotalValue?: TaggedScalarDto;
}

export class MortgageInformationResponse {
  @ApiProperty({ type: TaggedScalarDto })
  currentMortgageBalance: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  mortgageHolder: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  monthlyPayment: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  loanType: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  equityPosition: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  estimatedEquity: TaggedScalarDto;
}

export class ValuesExtractedFromWebResponse {
  @ApiProperty()
  parcelId: string;

  @ApiProperty()
  owner: string;

  @ApiProperty()
  occupancy: string; // Transformed from Boolean to Corporate Owned

  @ApiProperty()
  siteArea: string;

  @ApiProperty()
  buildingArea: string;

  @ApiProperty()
  zoning: string;

  @ApiProperty()
  yearBuilt: string;

  @ApiProperty()
  liens: string; // Transformed from Boolean to "Yes/No"

  @ApiProperty()
  judgments: string;

  @ApiProperty()
  county: string;

  @ApiProperty()
  currentMlsStatus: string;
}

export class ChainOfTitleEntryResponse {
  @ApiProperty()
  date: string;

  @ApiProperty()
  seller: string;

  @ApiProperty()
  buyer: string;

  @ApiProperty()
  price: string;

  @ApiProperty()
  instrument: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  transactionType: string;

  @ApiProperty()
  purchaseMethod: string;
}

@ApiExtraModels(TaggedScalarDto, TaggedStringListBlockDto)
export class PermittedLandUsesResponse {
  @ApiPropertyOptional({ type: TaggedStringListBlockDto })
  asOfRight?: TaggedStringListBlockDto;

  @ApiPropertyOptional({ type: TaggedStringListBlockDto })
  conditionalUses?: TaggedStringListBlockDto;

  @ApiPropertyOptional({ type: TaggedStringListBlockDto })
  prohibited?: TaggedStringListBlockDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  singleFamilyPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  twoFamilyPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  multiFamilyPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  commercialUsesPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  industrialUsesPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  aduLocalPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  aduStatePermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  shortTermRentalsPermitted?: TaggedScalarDto;
}

@ApiExtraModels(TaggedScalarDto)
export class DevelopmentControlsResponse {
  @ApiProperty({ type: TaggedScalarDto })
  maxFar: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  maxCoverage: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  maxImperviousCoveragePercentage: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  maxDensityDuPerAcre: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minimumBuildingAreaSqFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minimumLotAreaSqFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minimumLotWidthFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minimumBuildableStreetFrontage: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minimumFrontSetbackFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minimumSideSetbackFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minimumRearSetbackFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minSideYardAtLeastOneFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minSideYardBothFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  minLandscapedSpacePercentage: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  openSpacePercentage: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  privateOpenSpacePercentage: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  maximumBuildingHeightFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  hillsideOverlayDistrictLotAreaMinimumSqFt: TaggedScalarDto;

  @ApiProperty({ type: TaggedScalarDto })
  hillsideOverlayDistrictLotMinimumWidthFt: TaggedScalarDto;
}

/** Core property detail groups (DB + merged web), nested under `core` on the API. */
export class PropertyDetailCoreResponse {
  @ApiProperty()
  basicInfo: BasicInfoResponse;

  @ApiProperty()
  lastTransactionDetails?: LastTransactionDetailsResponse;

  @ApiProperty()
  location: LocationResponse;

  @ApiProperty()
  lotInformation: LotInformationResponse;

  @ApiProperty()
  zoningInformation: ZoningInformationResponse;

  @ApiProperty()
  assessmentAndTaxInformation: AssessmentAndTaxInformationResponse;

  @ApiProperty()
  mortgageInformation: MortgageInformationResponse;

  @ApiPropertyOptional({
    description:
      'Chain of title wrapped with source reference. `reference` reflects the winning (non-Database) source when available, otherwise Database.',
  })
  @IsOptional()
  chainOfTitle?: {
    data: ChainOfTitleEntryResponse[];
    reference: FieldReferenceDto;
  };

  @ApiProperty({ required: false })
  @IsOptional()
  permittedLandUses?: PermittedLandUsesResponse;

  @ApiProperty({ required: false })
  @IsOptional()
  developmentControls?: DevelopmentControlsResponse;
}

export class BasePropertyDetailResponseV2 {
  @ApiProperty({
    type: PropertyDetailCoreResponse,
    description:
      'Scalar leaves are `{ reference, value }` with Database provenance (see TaggedScalarDto).',
  })
  core: PropertyDetailCoreResponse;

  //we totally removed WebDataTaggedDto because it was very specific to assessor because county website was the
  //only website we were bringing data from earlier now with webSearch module we have a lot of sources so cant
  //type strict each source
  @ApiPropertyOptional({
    description:
      'Keyed web blocks (assessor, loopnet, …) as PropertyWebDataMap; legacy flat scrape object may still appear.',
  })
  @IsOptional()
  webData?: PropertyWebDataMap | Record<string, unknown>;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    description: 'Map of documentKey → { reference, data }',
  })
  @IsOptional()
  documentData?: Record<string, DocumentDataBlockDto>;
}

export class PropertyDetailResponseV2 extends BasePropertyDetailResponseV2 {
  @ApiProperty()
  propertyId: number;

  @ApiProperty({
    description:
      'Field and chain-of-title conflicts. Each `values[]` item may include `reference`: { mediaId, link, chip } (assessor URL for Web, presigned doc link for document keys, Database chip for DB).',
  })
  conflicts: ConflictsResult;

  @ApiProperty()
  comparableListing: ComparablePropertyResponse[];

  @ApiProperty()
  isComparableFetched: boolean;

  @ApiProperty()
  isAssessorDataFetched: boolean;

  @ApiProperty()
  isWebDataFetched: boolean;

  @ApiProperty({
    enum: ExternalInfoStatusEnum,
    enumName: 'ExternalInfoStatusEnum',
  })
  assessorStatus: ExternalInfoStatusEnum;

  @ApiProperty({
    enum: ExternalInfoStatusEnum,
    enumName: 'ExternalInfoStatusEnum',
  })
  webSearchStatus: ExternalInfoStatusEnum;

  @ApiProperty()
  reasonsOfRemoval:object
}

export class PropertyResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  propertyName: string;

  @ApiProperty()
  location: string;

  @ApiProperty()
  type: string;

  @ApiProperty()
  conflicts: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PropertyViewListItemResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  propertyId: number;

  @ApiProperty()
  propertyName: string;

  @ApiProperty()
  location: string;

  @ApiProperty()
  type: string;

  @ApiProperty()
  conflicts: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PropertyListingResponseV2 {
  @ApiProperty()
  properties: PropertyResponse[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  locationMetaData: object;
}

export class ComparablePropertyResponse {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 12345 })
  realestatePropertyId: number;

  @ApiProperty({ example: '2100 W New Hope Rd, Rogers, AR 72758' })
  address: string;

  @ApiProperty({ example: '13-4124-1232' })
  apn: string;

  @ApiProperty({ example: 'Office Building' })
  type: string;

  @ApiProperty({ example: '10,560' })
  buildingArea: string;

  @ApiProperty({ example: '11,761' })
  siteSize: string;

  @ApiProperty({ example: '425,000' })
  salePrice: string;

  @ApiProperty({ example: '2023-11-27' })
  saleDate: string;

  @ApiProperty({ example: '402' })
  pricePerSF: string;

  @ApiProperty({ example: 'C-2' })
  zoning: string;

  @ApiProperty({ example: '1996' })
  yearBuilt: string;

  @ApiProperty()
  longitude: number;

  @ApiProperty()
  latitude: number;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  polygon:ParcelBoundaryMapDetailsDto
}
