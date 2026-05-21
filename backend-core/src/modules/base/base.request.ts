import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';

/** Generic sort direction used across all listing requests. */
export enum SortDirection {
  ASC = 'ASC',
  DESC = 'DESC',
}

export class SearchListingRequest {
  @ApiProperty({
    description: 'Search by respective properties of the data',
  })
  @IsString()
  @IsOptional()
  search: string;
}

export class ListingRequest extends SearchListingRequest {
  @ApiProperty({ example: 1 })
  @IsInt()
  @IsOptional()
  @Transform(({ value }) => (value == null ? 1 : value))
  @Min(1)
  page: number = 1;

  @ApiProperty({ example: 10 })
  @IsInt()
  @IsOptional()
  @Transform(({ value }) => (value == null ? 10 : value))
  @Min(1)
  size: number = 10;

  /** Column to sort by. Each listing endpoint documents the valid values. */
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({
    enum: SortDirection,
    description: 'Sort direction. Defaults to DESC when omitted.',
    example: SortDirection.DESC,
  })
  @IsOptional()
  @IsEnum(SortDirection)
  sortOrder?: SortDirection;
}
