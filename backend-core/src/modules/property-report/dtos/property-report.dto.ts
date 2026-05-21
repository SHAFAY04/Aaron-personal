import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ReportTypeEnum } from 'src/constants/report.constant';
import { ListingRequest, SortDirection } from '../../base/base.request';
import { ReportStatusEnum } from '../entities/property-report.entity';

export class SaveReportRequest {
  @ApiProperty()
  @IsInt()
  @IsOptional()
  propertyId: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  htmlContent: string;

  @ApiProperty()
  @IsEnum(ReportStatusEnum)
  @IsOptional()
  status: ReportStatusEnum;
}

export class ReportGenRequest {
  @ApiProperty()
  @IsInt()
  @IsOptional()
  id: number;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  propertyId: number;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  realestatePropertyId: number;

  @ApiProperty({ enum: ReportTypeEnum })
  @IsEnum(ReportTypeEnum)
  @IsNotEmpty()
  reportType: ReportTypeEnum;

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  comparablePropertyIds: number[];
}

/** Sortable columns for `POST /property-report/report-listing`. */
export enum ReportListingSortBy {
  ID = 'id',
  CREATED_AT = 'createdAt',
  UPDATED_AT = 'updatedAt',
}

export class ReportListingRequest extends ListingRequest {
  @ApiProperty()
  @IsEnum(ReportStatusEnum)
  @IsOptional()
  status: ReportStatusEnum;

  @ApiPropertyOptional({
    enum: ReportListingSortBy,
    description:
      'Column to sort report listing by. Defaults to `updatedAt` when omitted.',
    example: ReportListingSortBy.UPDATED_AT,
  })
  @IsOptional()
  @IsEnum(ReportListingSortBy)
  declare sortBy?: ReportListingSortBy;

  @ApiPropertyOptional({
    enum: SortDirection,
    description: 'Sort direction. Defaults to DESC when omitted.',
    example: SortDirection.DESC,
  })
  @IsOptional()
  @IsEnum(SortDirection)
  declare sortOrder?: SortDirection;
}
