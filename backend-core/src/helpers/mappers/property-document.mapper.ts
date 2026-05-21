import { PropertyDocumentModel } from 'src/modules/property-document/entities/propertyDocuments.entity';
import { GetDocumentResponse } from 'src/modules/property-document/dtos/property-document.response';
import { MapToMediaResponse } from './media.mapper';

export async function MapToGetDocumentResponse(
  document: PropertyDocumentModel,
): Promise<GetDocumentResponse> {
  const result = new GetDocumentResponse();

  let media= await MapToMediaResponse(document.media)
  result.id = document.id;
  result.media = media;
  result.status = document.status
  return result;
}

export async function MapToDocumentListing(
  documents: PropertyDocumentModel[],
): Promise<GetDocumentResponse[]> {
  return Promise.all(documents.map((doc) => MapToGetDocumentResponse(doc)));
}
