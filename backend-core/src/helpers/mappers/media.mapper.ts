import { MediaModel } from 'src/modules/media/entities/media.entity';
import {
  CreateUploadResponse,
  GetMediaResponse,
} from 'src/modules/media/dtos/media.response.dto';
import {
  getPresignedUrl,
  getPresignedUrlWithDisposition,
  STSCredentials,
} from '../S3.helper';

export async function MapToMediaResponse(media: MediaModel) {
  let result = new GetMediaResponse();

  const viewUrl = await getPresignedUrl(media);
  result.url = viewUrl;
  result.viewUrl = viewUrl;
  result.downloadUrl = await getPresignedUrlWithDisposition(media);
  result.id = media.id;
  result.meta = media.meta;
  result.type = media.mediaType;
  result.status = media.mediaStatus;

  return result;
}

export async function MapToCreateUploadResponse(creds: STSCredentials) {
  const result = new CreateUploadResponse();

  result.id = creds.id;
  result.file_path = creds.file_path;
  result.access_key_id = creds.access_key_id;
  result.secret_access_key = creds.secret_access_key;
  result.session_token = creds.session_token;
  result.expiration = creds.expiration;

  return result;
}
