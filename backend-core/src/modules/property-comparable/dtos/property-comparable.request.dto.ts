import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import {
  ListingRequest,
  SearchListingRequest,
} from 'src/modules/base/base.request';

export class ComparableListingByPropertyRequest extends SearchListingRequest {
  @ApiProperty({ description: 'Property ID' })
  @IsInt()
  @IsNotEmpty()
  propertyId: number;

  @ApiPropertyOptional({
    description:
      'Filter by property type (e.g. Office Property); matched after title-case normalization',
  })
  @IsOptional()
  @IsString()
  comparablePropertyType?: string;

  @ApiPropertyOptional({
    description: 'Last sale on or after (YYYY-MM-DD), inclusive (UTC)',
  })
  @IsOptional()
  @IsString()
  comparableSaleDateFrom?: string;

  @ApiPropertyOptional({
    description: 'Last sale on or before (YYYY-MM-DD), inclusive (UTC)',
  })
  @IsOptional()
  @IsString()
  comparableSaleDateTo?: string;

  @IsOptional()
  @IsBoolean()
  includePolygon?:boolean
}

/** Body for `POST /property-comparable/comparable-listing/property-types`. */
export class ComparablePropertyTypesRequest extends ListingRequest {}
