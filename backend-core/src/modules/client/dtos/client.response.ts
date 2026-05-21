import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GetMediaResponse } from '../../media/dtos/media.response.dto';

export class ClientListingItemResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  reportsSentCount: number;

  @ApiPropertyOptional()
  lastReportSentAt: Date | null;
}

export class ClientReportDeliveryListingItemResponse {
  @ApiProperty()
  clientReportDocumentId: number;

  @ApiProperty()
  sentAt: Date;

  @ApiProperty()
  reportDisplayName: string;

  @ApiProperty()
  propertyAddressSnapshot: string;

  @ApiProperty()
  reportTitleSnapshot: string;

  @ApiProperty()
  reportTypeSnapshot: string;

  @ApiProperty()
  version: number;

  @ApiProperty()
  propertyReportId: number;

  @ApiProperty()
  propertyReportDocumentId: number;

  @ApiProperty({ type: () => GetMediaResponse })
  media: GetMediaResponse;
}
