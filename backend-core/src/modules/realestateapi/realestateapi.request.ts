import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsInt,
  IsOptional,
  IsString,
  MinLength,
  IsArray,
  ArrayNotEmpty,
  ArrayUnique,
  IsEnum,
  IsNotEmpty,
  MaxLength,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PropertyRequest } from '../property/property.request';

export enum AutoCompleteSearchTypeEnum {
  FullAddress = 'A', // Full address
  Street = 'S', // Street
  CityState = 'C', // City + State
  County = 'N', // County
  Neighborhood = 'G', // Neighborhood
  Zip = 'Z', // Zip
  State = 'T', // State
  APN = 'P', // APN
}

export class AutoCompleteRequest {
  @ApiProperty({
    description: 'Full name or partial address (minimum 3 characters)',
    required: true,
    minLength: 3,
  })
  @IsString()
  @MinLength(3)
  @IsNotEmpty()
  search: string;

  @ApiProperty({
    description:
      'Filter results by specifying desired search types. Options: A (full address), S (street), C (city+state), N (county), G (neighborhood), Z (zip), T (state), P (APN)',
    required: false,
    isArray: true,
    enum: AutoCompleteSearchTypeEnum,
    example: [
      AutoCompleteSearchTypeEnum.FullAddress,
      AutoCompleteSearchTypeEnum.APN,
    ],
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsOptional()
  @IsEnum(AutoCompleteSearchTypeEnum, { each: true })
  @Type(() => String)
  search_types: AutoCompleteSearchTypeEnum[];

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  latitude: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  longitude: number;

  @ApiProperty({ required: false })
  @IsInt()
  @IsOptional()
  precision: number;
}

export class PropertySearchRequest extends PropertyRequest {
  @ApiProperty({
    description:
      'Fully formatted address for a property search. This should include house, street, city, state and zip.',
    required: false,
  })
  @IsString()
  @IsOptional()
  address: string;

  @ApiProperty({
    description:
      'Used to search for specific house numbers. Must be accompanied with state or zip to limit results.',
    required: false,
  })
  @IsString()
  @IsOptional()
  house: string;

  @ApiProperty({
    description:
      'Used to search searching street names only. Must be accompanied with state or zip to limit results.',
    required: false,
  })
  @IsString()
  @IsOptional()
  street: string;

  @ApiProperty({
    description:
      'Used to search within a city only. Must be accompanied with state or zip to limit results.',
    required: false,
  })
  @IsString()
  @IsOptional()
  city: string;

  @ApiProperty({
    description:
      'Used to search within a state. Must be accompanied by city, house, or street to limit results.',
    required: false,
  })
  @IsString()
  @IsOptional()
  state: string;

  @ApiProperty({
    description:
      'Used to search within a county. Must be accompanied by state, or zip.',
    required: false,
  })
  @IsString()
  @IsOptional()
  county: string;

  @ApiProperty({
    description: 'Used to search within a US zip code',
    required: false,
  })
  @IsString()
  @MaxLength(5)
  @MinLength(5)
  @IsOptional()
  declare zip: string; // already defined in parent

  @ApiProperty({
    description:
      'Filter results by specifying desired search types. Options: A (full address), S (street), C (city+state), N (county), G (neighborhood), Z (zip), T (state), P (APN)',
    required: false,
    enum: AutoCompleteSearchTypeEnum,
    examples: [
      AutoCompleteSearchTypeEnum.FullAddress,
      AutoCompleteSearchTypeEnum.CityState,
      AutoCompleteSearchTypeEnum.Zip,
    ],
  })
  @IsOptional()
  @IsEnum(AutoCompleteSearchTypeEnum)
  @Type(() => String)
  search_type: AutoCompleteSearchTypeEnum;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  latitude: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  longitude: number;

  @ApiProperty({ required: false })
  @IsInt()
  @IsOptional()
  ids: number;

  @ApiProperty({ required: false })
  @IsInt()
  @IsOptional()
  size: number;
}

export class PropertyDetailRequest extends PropertyRequest {}

export class ComparableListingRequest {
  //this is basically the size of properties you want
  //even goes in the realestateapi's propertySearch api as size field.
  @IsNumber()
  size: number;

  //SFR,MFR,LAND,CONDO,MOBILE,OTHER
  @IsString()
  propertyType: string;

  //will use this to set a criteria for propertySearch Api's building_area_min ,building_area_max fields
  @IsNumber()
  buildingAreaInSquareFoot: number;

  //will use this to set criteria for last_sale_min, last_sale_max
  //also will not touch assessed value and market value they since they belong to the taxInfo table
  //minimum last sale would be max -15%  of current price
  //maximum last sale would be max plus 15% of current price
  @IsNumber()
  lastSalePrice: number;

  //will use a 5 mile radius
  @IsNumber()
  longitude: number;

  @IsNumber()
  latitude: number;
}
