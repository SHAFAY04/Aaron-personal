import { ListingResponse } from 'src/modules/base/base.response';
import {
  ClientListingItemResponse,
  ClientReportDeliveryListingItemResponse,
} from 'src/modules/client/dtos/client.response';
import { ClientReportDocumentModel } from 'src/modules/client/entities/client-report-document.entity';
import { MapToMediaResponse } from './media.mapper';

export function mapClientListingItemFromRawRow(
  row: Record<string, string | number | Date | null>,
): ClientListingItemResponse {
  const result = new ClientListingItemResponse();
  // Client row id (ClientModel primary key from the paginated clients query).
  result.id = Number(row.id);
  result.email = String(row.email);
  result.name = String(row.name);
  result.createdAt = row.createdAt as Date;
  result.updatedAt = row.updatedAt as Date;
  result.reportsSentCount = Number(row.reportsSentCount ?? 0);
  result.lastReportSentAt =
    row.lastReportSentAt != null ? (row.lastReportSentAt as Date) : null;
  return result;
}

export function mapToClientPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  size: number,
): ListingResponse<T[]> {
  const result = new ListingResponse<T[]>();
  result.currentPage = page;
  result.data = data;
  result.pageSize = size;
  result.total = total;
  result.hasPrevPage = page > 1;
  result.hasNextPage = page * size < total;
  return result;
}

export async function mapClientReportDeliveryListingItem(
  delivery: ClientReportDocumentModel,
): Promise<ClientReportDeliveryListingItemResponse> {
  const prd = delivery.propertyReportDocument;
  if (!prd?.media) {
    throw new Error(
      'Property report document media must be loaded for client report listing',
    );
  }

  const result = new ClientReportDeliveryListingItemResponse();
  result.clientReportDocumentId = delivery.id;
  result.sentAt = delivery.sentAt;
  result.reportDisplayName =
    delivery.reportDisplayName ?? prd.propertyAddressSnapshot;
  result.propertyAddressSnapshot = prd.propertyAddressSnapshot;
  result.reportTitleSnapshot = prd.reportTitleSnapshot;
  result.reportTypeSnapshot = prd.reportTypeSnapshot;
  result.version = prd.version;
  result.propertyReportId = prd.propertyReportId;
  result.propertyReportDocumentId = delivery.propertyReportDocumentId;
  result.media = await MapToMediaResponse(prd.media);
  return result;
}

export async function mapClientReportDeliveryListingItems(
  deliveries: ClientReportDocumentModel[],
): Promise<ClientReportDeliveryListingItemResponse[]> {
  return Promise.all(
    deliveries.map((d) => mapClientReportDeliveryListingItem(d)),
  );
}

