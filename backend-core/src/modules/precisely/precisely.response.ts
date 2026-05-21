import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
  IsObject,
} from 'class-validator';

/**
 * GeoPoint / Center DTO
 */
export class CenterDto {
  @IsString()
  type: string;

  @IsArray()
  @IsNumber({}, { each: true })
  coordinates: number[]; // [lng, lat, elevation?]
}

/**
 * Geometry DTO (Polygon / Multi types)
 */
export class GeometryDto {
  @IsString()
  type: string;

  // coordinates can be nested arrays depending on GeoJSON type.
  // For Polygon: number[][][] ; for Point: number[] ; use any to be flexible but validate nested arrays of numbers at usage points.
  @IsArray()
  coordinates: any;
}

/**
 * Address DTO used in parcelList and matchedAddress
 */
export class AddressDto {
  @IsString()
  @IsOptional()
  mainAddressLine?: string;

  @IsString()
  @IsOptional()
  areaName1?: string;

  @IsString()
  @IsOptional()
  areaName2?: string;

  @IsString()
  @IsOptional()
  areaName3?: string;

  @IsString()
  @IsOptional()
  postCode?: string;

  @IsString()
  @IsOptional()
  postCodeExt?: string;

  @IsString()
  @IsOptional()
  unitType?: string;

  @IsString()
  @IsOptional()
  unitValue?: string;

  // Additional address fields used in matchedAddress
  @IsString()
  @IsOptional()
  formattedAddress?: string;

  @IsString()
  @IsOptional()
  addressLastLine?: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsString()
  @IsOptional()
  addressNumber?: string;

  @IsString()
  @IsOptional()
  streetName?: string;
}

/**
 * Parcel item inside parcelList
 */
export class ParcelItemDto {
  @IsString()
  @IsOptional()
  id?: string;

  @IsString()
  @IsOptional()
  preciselyId?: string;

  @IsString()
  @IsOptional()
  parentPreciselyId?: string;

  @ValidateNested()
  @Type(() => AddressDto)
  @IsOptional()
  address?: AddressDto;

  @IsString()
  @IsOptional()
  taxApn?: string;

  @IsString()
  @IsOptional()
  taxAccountNumber?: string;

  @IsString()
  @IsOptional()
  propLinkId?: string;
}

/**
 * Adjacent parcel boundary entry (structure is same as top-level parcel but kept separate for clarity)
 */
export class AdjacentParcelDto {
  @IsString()
  @IsOptional()
  parcelApn?: string;

  @IsString()
  @IsOptional()
  geoId?: string;

  @ValidateNested()
  @Type(() => CenterDto)
  @IsOptional()
  center?: CenterDto;

  @IsString()
  @IsOptional()
  countyfips?: string;

  @IsString()
  @IsOptional()
  parcelAreaSqFt?: string;

  @ValidateNested()
  @Type(() => GeometryDto)
  @IsOptional()
  geometry?: GeometryDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParcelItemDto)
  @IsOptional()
  parcelList?: ParcelItemDto[];
}

/**
 * Matched Address DTO (top-level matchedAddress)
 */
export class MatchedAddressDto extends AddressDto {
  // inherits fields from AddressDto; kept separate for semantic clarity if you want extra validators later
}

/**
 * Root DTO representing the whole response
 */
export class ParcelBoundaryResponseDto {
  @IsString()
  @IsOptional()
  parcelApn?: string;

  @IsString()
  @IsOptional()
  geoId?: string;

  @ValidateNested()
  @Type(() => CenterDto)
  @IsOptional()
  center?: CenterDto;

  @IsString()
  @IsOptional()
  countyfips?: string;

  @IsString()
  @IsOptional()
  parcelAreaSqFt?: string;

  @ValidateNested()
  @Type(() => GeometryDto)
  @IsOptional()
  geometry?: GeometryDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParcelItemDto)
  @IsOptional()
  parcelList?: ParcelItemDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdjacentParcelDto)
  @IsOptional()
  adjacentParcelBoundary?: AdjacentParcelDto[];

  @ValidateNested()
  @Type(() => MatchedAddressDto)
  @IsOptional()
  matchedAddress?: MatchedAddressDto;
}
