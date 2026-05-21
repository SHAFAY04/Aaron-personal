import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ListingRequest, SortDirection } from '../base/base.request';
import {
  DocumentDataBlockDto,
  FieldReferenceDto,
  PropertyWebDataMap,
  TaggedScalarDto,
  TaggedStringListBlockDto,
} from './dtos/property-view-tagged.dto';
import { PatchSwotDTO } from '../property-swot/dtos/property-swot.request.dto';
import { CustomFieldEntryDTO } from '../custom-field/dtos/custom-field.request.dto';
import { ChainOfTitleEntryResponse } from './property.response';

export class PropertyRequest {
  @ApiProperty({ description: 'Property ID', required: false })
  @IsInt()
  @IsOptional()
  propertyId: number;

  @ApiProperty({ description: 'Realestate Property ID', required: false })
  @IsInt()
  @IsOptional()
  realestatePropertyId: number;

  @ApiProperty({ description: 'Property APN', required: false })
  @IsString()
  @IsOptional()
  apn: string;

  @ApiProperty({ description: 'Property Zip Code', required: false })
  @IsString()
  @MaxLength(5)
  @MinLength(5)
  @IsOptional()
  zip: string;

  @ApiPropertyOptional({
    description: 'Include data from assessor scraper',
    default: false,
  })
  @IsOptional()
  includeAssessorData: boolean;

  @ApiPropertyOptional({
    description: 'Include data from web sources (e.g., Zillow, Redfin)',
    default: false,
  })
  @IsOptional()
  includeWebData: boolean;

  @ApiPropertyOptional({
    description: 'Include comparable listing data',
    default: false,
  })
  @IsOptional()
  includeComparableListing: boolean;
}

export class BasicInfoRequest {
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  propertyType: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  parcelId: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  owner: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  occupancy: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  siteArea: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  buildingArea: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  zoning: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  yearBuilt: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  liens: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  judgments: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  county: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  currentMlsStatus: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  longitude: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  latitude: TaggedScalarDto;
}

// export class LastTransactionDetailsRequest {
//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   date: TaggedScalarDto;

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   transactionType: TaggedScalarDto;

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   price: TaggedScalarDto;

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   pricePerSf: TaggedScalarDto;

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   seller: TaggedScalarDto;

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   buyer: TaggedScalarDto;

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   instrument: TaggedScalarDto;

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   source: TaggedScalarDto;

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => TaggedScalarDto)
//   purchaseMethod: TaggedScalarDto;
// }

export class LocationRequest {
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  address: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  county: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  censusTract: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  censusBlock: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  legalDescription: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  nearbyLandmarks: TaggedScalarDto;
}

export class LotInformationRequest {
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  lotWidth: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  lotDepth: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  frontage: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  elevation: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  floodplain: TaggedScalarDto;
}

export class ZoningInformationRequest {
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  zoningDistrict: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  landUse: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  propertyUse: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  frontSetback: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  parking: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  apn: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  propertyClass: TaggedScalarDto;
}

export class AssessmentAndTaxInformationRequest {
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  assessmentYear: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  landValue: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  buildingValue: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  totalAssessed: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  marketValue: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  taxesDue: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  taxYear: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  marketLandValue: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  marketImprovementValue: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  taxableLandValue?: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  taxableBuildingValue?: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  taxableTotalValue?: TaggedScalarDto;
}

export class MortgageInformationRequest {
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  currentMortgageBalance: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  mortgageHolder: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  monthlyPayment: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  loanType: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  equityPosition: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  estimatedEquity: TaggedScalarDto;
}

export class ChainOfTitleEntryRequest {
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  date: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  seller: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  buyer: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  price: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  instrument: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  source: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  transactionType: TaggedScalarDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  purchaseMethod: TaggedScalarDto;
}

export class PermittedLandUsesRequest {
  @ApiPropertyOptional({ type: TaggedStringListBlockDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedStringListBlockDto)
  asOfRight?: TaggedStringListBlockDto;

  @ApiPropertyOptional({ type: TaggedStringListBlockDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedStringListBlockDto)
  conditionalUses?: TaggedStringListBlockDto;

  @ApiPropertyOptional({ type: TaggedStringListBlockDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedStringListBlockDto)
  prohibited?: TaggedStringListBlockDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  singleFamilyPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  twoFamilyPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  multiFamilyPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  commercialUsesPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  industrialUsesPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  aduLocalPermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  aduStatePermitted?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  shortTermRentalsPermitted?: TaggedScalarDto;
}

export class DevelopmentControlsRequest {
  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  maxFar?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  maxCoverage?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  maxImperviousCoveragePercentage?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  maxDensityDuPerAcre?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minimumBuildingAreaSqFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minimumLotAreaSqFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minimumLotWidthFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minimumBuildableStreetFrontage?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minimumFrontSetbackFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minimumSideSetbackFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minimumRearSetbackFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minSideYardAtLeastOneFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minSideYardBothFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  minLandscapedSpacePercentage?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  openSpacePercentage?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  privateOpenSpacePercentage?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  maximumBuildingHeightFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  hillsideOverlayDistrictLotAreaMinimumSqFt?: TaggedScalarDto;

  @ApiPropertyOptional({ type: TaggedScalarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaggedScalarDto)
  hillsideOverlayDistrictLotMinimumWidthFt?: TaggedScalarDto;
}

// export class ChainOfTitleBlockRequest {
//   @IsOptional()
//   @IsArray()
//   @ValidateNested({ each: true })
//   @Type(() => ChainOfTitleEntryRequest)
//   data?: ChainOfTitleEntryRequest[];

//   @IsOptional()
//   @ValidateNested()
//   @Type(() => FieldReferenceDto)
//   reference?: FieldReferenceDto;
// }

export class UpdatePropertyCoreRequest {
  @IsOptional()
  @ValidateNested()
  @Type(() => BasicInfoRequest)
  basicInfo: BasicInfoRequest;

  // @IsOptional()
  // @ValidateNested()
  // @Type(() => LastTransactionDetailsRequest)
  // lastTransactionDetails: LastTransactionDetailsRequest;

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationRequest)
  location: LocationRequest;

  @IsOptional()
  @ValidateNested()
  @Type(() => LotInformationRequest)
  lotInformation: LotInformationRequest;

  @IsOptional()
  @ValidateNested()
  @Type(() => ZoningInformationRequest)
  zoningInformation: ZoningInformationRequest;

  @IsOptional()
  @ValidateNested()
  @Type(() => AssessmentAndTaxInformationRequest)
  assessmentAndTaxInformation: AssessmentAndTaxInformationRequest;

  @IsOptional()
  @ValidateNested()
  @Type(() => MortgageInformationRequest)
  mortgageInformation: MortgageInformationRequest;

  @ApiPropertyOptional({
    description:
      'Chain of title wrapped with source reference. `reference` reflects the winning (non-Database) source when available, otherwise Database.',
  })
  @IsOptional()
  chainOfTitle?: {
    data: ChainOfTitleEntryResponse[];
    reference: FieldReferenceDto;
  };

  @ApiPropertyOptional({ type: PermittedLandUsesRequest })
  @IsOptional()
  @ValidateNested()
  @Type(() => PermittedLandUsesRequest)
  permittedLandUses?: PermittedLandUsesRequest;

  @ApiPropertyOptional({ type: DevelopmentControlsRequest })
  @IsOptional()
  @ValidateNested()
  @Type(() => DevelopmentControlsRequest)
  developmentControls?: DevelopmentControlsRequest;
}

export class UpdatePropertyDetailsRequestV2 {
  @ApiProperty()
  @IsInt()
  id: number;

  @ApiPropertyOptional({ type: UpdatePropertyCoreRequest })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdatePropertyCoreRequest)
  core: UpdatePropertyCoreRequest;
}

export class ComparableListingEntryRequest {
  @IsOptional()
  @IsNumber()
  id: number;

  @IsOptional()
  @IsString()
  realestatePropertyId: string;

  @IsOptional()
  @IsString()
  address: string;

  @IsOptional()
  @IsString()
  type: string;

  @IsOptional()
  @IsString()
  buildingArea: string;

  @IsOptional()
  @IsString()
  siteSize: string;

  @IsOptional()
  @IsString()
  salePrice: string;

  @IsOptional()
  @IsString()
  saleDate: string;

  @IsOptional()
  @IsString()
  pricePerSF: string;

  @IsOptional()
  @IsString()
  zoning: string;

  @IsOptional()
  @IsString()
  yearBuilt: string;

  @IsOptional()
  @IsNumber()
  longitude: number;

  @IsOptional()
  @IsNumber()
  latitude: number;
}

export class UpdatePropertyViewDataRequest {
  @ApiPropertyOptional({ type: UpdatePropertyCoreRequest })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdatePropertyCoreRequest)
  core?: UpdatePropertyCoreRequest;

  @ApiPropertyOptional({
    description: 'Keyed web blocks (PropertyWebDataMap) or legacy flat object',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  webData?: PropertyWebDataMap | Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Map of documentKey → { reference, data }',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  documentData?: Record<string, DocumentDataBlockDto>;

  @IsOptional()
  @IsObject()
  conflicts?: Record<string, any>;

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  comparablePropertyIds?: number[];

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => PatchSwotDTO)
  swotData?: PatchSwotDTO;
}

export class UpdatePropertyViewRequest {
  @ApiProperty()
  @IsInt()
  propertyId: number;

  @ApiPropertyOptional({ type: UpdatePropertyViewDataRequest })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdatePropertyViewDataRequest)
  data?: UpdatePropertyViewDataRequest;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CustomFieldEntryDTO)
  customFields?: CustomFieldEntryDTO[];
}

/** Sortable columns for `POST /property/property-view-listing`. */
export enum PropertyViewListingSortBy {
  ID = 'id',
  CREATED_AT = 'createdAt',
  UPDATED_AT = 'updatedAt',
}

export class PropertyListingRequest extends ListingRequest {
  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({
    description: 'Filter property-view listing by conflicts flag',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return null;
  })
  hasConflicts?: boolean;

  @ApiPropertyOptional({
    enum: PropertyViewListingSortBy,
    description:
      'Column to sort property-view listing by. Defaults to `updatedAt` when omitted.',
    example: PropertyViewListingSortBy.UPDATED_AT,
  })
  @IsOptional()
  @IsEnum(PropertyViewListingSortBy)
  declare sortBy?: PropertyViewListingSortBy;

  @ApiPropertyOptional({
    enum: SortDirection,
    description: 'Sort direction. Defaults to DESC when omitted.',
    example: SortDirection.DESC,
  })
  @IsOptional()
  @IsEnum(SortDirection)
  declare sortOrder?: SortDirection;
}

/** Body for `POST /property/property-view-listing/property-types`. */
export class PropertyTypesListingRequest extends ListingRequest {}

/** Body for `POST /property/location-counts`. */
export class LocationCountsListingRequest extends ListingRequest {}

/** Body for `DELETE /property/delete-multi-property-data`. */
export class DeleteMultiPropertyDataRequest {
  @ApiProperty({
    description: 'List of property IDs whose non-core data should be deleted',
    type: [Number],
    example: [1, 2, 3],
  })
  @IsArray()
  @IsInt({ each: true })
  @IsNotEmpty()
  propertyIds: number[];
}
