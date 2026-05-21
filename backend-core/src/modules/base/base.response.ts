import { ApiProperty } from '@nestjs/swagger';
import { PropertyResponse } from '../property/property.response';

export class ListingResponse<T = any> {
  @ApiProperty()
  data: T;

  @ApiProperty()
  currentPage: number;

  @ApiProperty()
  pageSize: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  hasPrevPage: boolean;

  @ApiProperty()
  hasNextPage: boolean;
}

export class ReportListingResponse {
  @ApiProperty()
  data: any;

  @ApiProperty()
  currentPage: number;

  @ApiProperty()
  pageSize: number;

  @ApiProperty()
  total: number;
}

export class ListingResponseV2<T> {
  @ApiProperty()
  data: T;

  @ApiProperty()
  currentPage: number;

  @ApiProperty()
  pageSize: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  hasPrevPage: boolean;

  @ApiProperty()
  hasNextPage: boolean;
}
