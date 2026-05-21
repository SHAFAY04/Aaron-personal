import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  Validate,
  ValidateNested,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { ListingRequest, SortDirection } from 'src/modules/base/base.request';

/** Sortable columns for the client directory listing (`POST client/listing`). */
export enum ClientListingSortBy {
  ID = 'id',
  NAME = 'name',
  EMAIL = 'email',
  CREATED_AT = 'createdAt',
  REPORTS_SENT_COUNT = 'reportsSentCount',
  LAST_REPORT_SENT_AT = 'lastReportSentAt',
}

@ValidatorConstraint({ name: 'deliveryDateRange', async: false })
export class DeliveryDateRangeConstraint implements ValidatorConstraintInterface {
  validate(value: ClientListingFiltersDto | undefined | null): boolean {
    if (value == null) return true;
    const { startDate, endDate } = value;
    if (!startDate && !endDate) return true;
    // endDate alone without startDate is not allowed
    if (!startDate && endDate) return false;
    // startDate alone is valid (single-day filter)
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

export class ClientListingFiltersDto {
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

/** Client listing and per-client reports listing: pagination, search, optional delivery window. */
export class ClientListingRequest extends ListingRequest {
  @ApiPropertyOptional({ type: ClientListingFiltersDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ClientListingFiltersDto)
  @Validate(DeliveryDateRangeConstraint)
  filters?: ClientListingFiltersDto;

  @ApiPropertyOptional({
    enum: SortDirection,
    description:
      'Sort deliveries by report sent time (`sent_at`). Used by reports listing only; defaults to DESC when omitted.',
    example: SortDirection.DESC,
  })
  @IsOptional()
  @IsEnum(SortDirection)
  sort?: SortDirection;

  @ApiPropertyOptional({
    enum: ClientListingSortBy,
    description:
      'Column to sort clients by in the directory listing (`POST client/listing`). Defaults to `lastReportSentAt` when omitted.',
    example: ClientListingSortBy.LAST_REPORT_SENT_AT,
  })
  @IsOptional()
  @IsEnum(ClientListingSortBy)
  declare sortBy?: ClientListingSortBy;
}
