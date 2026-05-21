import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { ListingRequest } from 'src/modules/base/base.request';
import { PropertyViewSectionEnum } from '../enums/property-view-section.enum';

export class CustomFieldEntryDTO {
  @ApiProperty()
  @IsInt()
  id: number;

  @ApiProperty()
  @IsString()
  value: string;
}

export class CreateCustomFieldRequest {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  keyName: string;

  @ApiProperty({ enum: PropertyViewSectionEnum })
  @IsEnum(PropertyViewSectionEnum)
  section: PropertyViewSectionEnum;
}

export class CustomFieldListingRequest extends ListingRequest {
  @ApiPropertyOptional({ enum: PropertyViewSectionEnum })
  @IsOptional()
  @IsEnum(PropertyViewSectionEnum)
  section?: PropertyViewSectionEnum;
}
