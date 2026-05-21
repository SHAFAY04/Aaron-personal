import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Validate,
  ValidateNested,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { ListingRequest, SortDirection } from 'src/modules/base/base.request';
import { PropertyMarketContextDocumentStatusEnum } from '../entities/property-market-context-document.entity';

export class ProcessMarketContextDocumentUploadDTO {
  @ApiProperty()
  @IsInt()
  mediaId: number;
}

export class ProcessMarketContextDocumentUploadListDTO {
  @ApiProperty({ type: [ProcessMarketContextDocumentUploadDTO] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProcessMarketContextDocumentUploadDTO)
  items: ProcessMarketContextDocumentUploadDTO[];
}

export class AnswerMarketContextQueryDTO {
  @ApiProperty({
    description: 'Natural language question for the knowledge base.',
  })
  @IsString()
  @IsNotEmpty()
  userQuery: string;
}

@ValidatorConstraint({ name: 'marketContextDocumentDateRange', async: false })
export class MarketContextDocumentDateRangeConstraint implements ValidatorConstraintInterface {
  validate(value: MarketContextDocumentFiltersDto | undefined | null): boolean {
    if (value == null) return true;
    const { startDate, endDate } = value;
    if (!startDate && !endDate) return true;
    if (!startDate && endDate) return false;
    if (startDate && !endDate) {
      return !Number.isNaN(new Date(startDate).getTime());
    }
    const s = new Date(startDate!).getTime();
    const e = new Date(endDate!).getTime();
    return !Number.isNaN(s) && !Number.isNaN(e) && s <= e;
  }

  defaultMessage(): string {
    return 'filters.endDate requires filters.startDate, and startDate must be before or equal to endDate';
  }
}

export class MarketContextDocumentFiltersDto {
  @ApiPropertyOptional({
    description:
      'Inclusive range start (ISO 8601). Date-only strings (YYYY-MM-DD) are interpreted as UTC start of day.',
    example: '2026-04-01',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description:
      'Inclusive range end (ISO 8601). Date-only strings (YYYY-MM-DD) are interpreted as UTC end of day.',
    example: '2026-04-05',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

/** Body for `POST /property-market-context-document/document-status-batch`. */
export class DocumentStatusBatchRequestDTO {
  @ApiProperty({
    description: 'Property market context document IDs to fetch status for',
    type: [Number],
    example: [1, 2, 3],
  })
  @IsArray()
  @IsInt({ each: true })
  documentIds: number[];
}

/** Body schema when retry is invoked with JSON (route uses `:documentId` param). */
export class RetryFailedDocumentRequestDTO {
  @ApiProperty({
    description:
      'Same as path param `documentId` when using `POST /retry-failed-document/:documentId`.',
    example: 42,
  })
  @IsInt()
  propertyMarketContextDocumentId: number;
}

/** Body for `DELETE /property-market-context-document/document-delete-multi`. */
export class DeleteMultiMarketContextDocumentRequest {
  @ApiProperty({
    description: 'List of document IDs to delete',
    type: [Number],
    example: [1, 2, 3],
  })
  @IsArray()
  @IsInt({ each: true })
  @IsNotEmpty()
  documentIds: number[];
}

/** Sortable columns for `POST /property-market-context-document/document-listing`. */
export enum MarketContextDocumentListingSortBy {
  ID = 'id',
  CREATED_AT = 'createdAt',
  UPDATED_AT = 'updatedAt',
}

export class MarketContextDocumentListingRequest extends ListingRequest {
  @ApiProperty({
    enum: PropertyMarketContextDocumentStatusEnum,
    required: false,
  })
  @IsEnum(PropertyMarketContextDocumentStatusEnum)
  @IsOptional()
  status?: PropertyMarketContextDocumentStatusEnum;

  @ApiPropertyOptional({ type: MarketContextDocumentFiltersDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => MarketContextDocumentFiltersDto)
  @Validate(MarketContextDocumentDateRangeConstraint)
  filters?: MarketContextDocumentFiltersDto;

  @ApiPropertyOptional({
    enum: MarketContextDocumentListingSortBy,
    description:
      'Column to sort document listing by. Defaults to `createdAt` when omitted.',
    example: MarketContextDocumentListingSortBy.CREATED_AT,
  })
  @IsOptional()
  @IsEnum(MarketContextDocumentListingSortBy)
  declare sortBy?: MarketContextDocumentListingSortBy;

  @ApiPropertyOptional({
    enum: SortDirection,
    description: 'Sort direction. Defaults to DESC when omitted.',
    example: SortDirection.DESC,
  })
  @IsOptional()
  @IsEnum(SortDirection)
  declare sortOrder?: SortDirection;
}
