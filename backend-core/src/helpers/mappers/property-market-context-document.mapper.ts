import { PropertyMarketContextDocumentModel } from 'src/modules/market-context-document/entities/property-market-context-document.entity';
import { GetMarketContextDocumentResponse } from 'src/modules/market-context-document/dtos/market-context-document.response';
import { MapToMediaResponse } from './media.mapper';
import { ListingResponse } from 'src/modules/base/base.response';

export async function MapToGetMarketContextDocumentResponse(
  document: PropertyMarketContextDocumentModel,
): Promise<GetMarketContextDocumentResponse> {
  const result = new GetMarketContextDocumentResponse();

  const media = await MapToMediaResponse(document.media);
  result.id = document.id;
  result.key = document.key;
  result.media = media;
  result.status = document.status;
  result.createdAt = document.createdAt;
  return result;
}

export async function MapToMarketContextDocumentListing(
  documents: PropertyMarketContextDocumentModel[],
): Promise<GetMarketContextDocumentResponse[]> {
  return Promise.all(
    documents.map((doc) => MapToGetMarketContextDocumentResponse(doc)),
  );
}

export async function MapToMarketContextDocumentListingWithPaginationResponse(
  documents: GetMarketContextDocumentResponse[],
  total: number,
  page: number,
  size: number,
) {
  const result = new ListingResponse<GetMarketContextDocumentResponse[]>();
  result.currentPage = page;
  result.data = documents;
  result.pageSize = size;
  result.total = total;
  result.hasPrevPage = page > 1;
  result.hasNextPage = page * size < total;

  return result;
}
