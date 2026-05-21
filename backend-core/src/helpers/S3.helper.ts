import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { STSClient, AssumeRoleCommand } from '@aws-sdk/client-sts';
import { MediaModel } from 'src/modules/media/entities/media.entity';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';

const stsClient = new STSClient({
  region: process.env.S3_BUCKET_REGION_NAME,
  credentials: {
    accessKeyId: process.env.S3_BUCKET_ACCESS_KEY as string,
    secretAccessKey: process.env.S3_BUCKET_SECRET_KEY as string,
  },
});
const s3client = new S3Client({
  region: process.env.S3_BUCKET_REGION_NAME,
  credentials: {
    accessKeyId: process.env.S3_BUCKET_ACCESS_KEY as string,
    secretAccessKey: process.env.S3_BUCKET_SECRET_KEY as string,
  },
});

//response interface for the temporary credentials
export interface STSCredentials {
  id: number;
  file_path: string;
  access_key_id: string;
  secret_access_key: string;
  session_token: string;
  expiration: string;
}

export async function getTemporaryCredentials(
  mediaId: number,
  filePath: string,
  duration: number = 3600,
): Promise<STSCredentials> {
  const bucketName = process.env.S3_BUCKET_BUCKET_NAME;
  const roleArn = process.env.S3_BUCKET_UPLOAD_ROLE_ARN;

  const command = new AssumeRoleCommand({
    RoleArn: roleArn,
    RoleSessionName: `mediaupload-${mediaId}`,
    DurationSeconds: duration,
    Policy: JSON.stringify({
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Action: [
            's3:PutObject',
            's3:AbortMultipartUpload',
            's3:GetObject',
            's3:ListMultipartUploadParts',
          ],
          // Restrict to the specific resource path
          Resource: `arn:aws:s3:::${bucketName}/${filePath}`,
        },
      ],
    }),
  });

  try {
    const response = await stsClient.send(command);
    const creds = response.Credentials;

    if (creds) {
      return {
        id: mediaId,
        file_path: filePath,
        access_key_id: creds.AccessKeyId as string,
        secret_access_key: creds.SecretAccessKey as string,
        session_token: creds.SessionToken as string,
        expiration: creds.Expiration?.toISOString() as string,
      };
    }
    throw new Error('Failed to get temporary credentials');
  } catch (error) {
    console.error(`STS temporary credentials failed: ${error.message}`);
    throw error;
  }
}

export async function getPresignedUrl(
  media: MediaModel,
  expiresIn = 3600,
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_BUCKET_NAME,
    Key: media.filePath,
    ResponseContentDisposition: 'inline',
    ...(media.meta?.mime_type
      ? { ResponseContentType: media.meta.mime_type }
      : {}),
  });

  return await getSignedUrl(s3client, command, { expiresIn });
}

/** Max lifetime for SigV4 presigned GET URLs (7 days). */
const PRESIGNED_URL_MAX_EXPIRES_SEC = 604800;

/**
 * Presigned GET for long-lived references (e.g. conflict `sourceReference.link`).
 * AWS does not support truly non-expiring presigned URLs; this uses the maximum allowed TTL.
 */
export async function getPresignedUrlWithoutExpiry(
  media: MediaModel,
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_BUCKET_NAME,
    Key: media.filePath,
    ResponseContentDisposition: 'inline',
    ...(media.meta?.mime_type
      ? { ResponseContentType: media.meta.mime_type }
      : {}),
  });

  return await getSignedUrl(s3client, command, {
    expiresIn: PRESIGNED_URL_MAX_EXPIRES_SEC,
  });
}

export async function getPresignedUrlWithDisposition(
  media: MediaModel,
  expiresIn = 3600,
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_BUCKET_NAME,
    Key: media.filePath,
    ResponseContentDisposition: `attachment; filename="${media.filePath.split('/').pop()}"`,
  });

  return await getSignedUrl(s3client, command, { expiresIn });
}

/**
 * Backend-only direct upload to S3 (e.g. server-generated PDFs). Not used by the
 * frontend temporary-credentials upload flow (see getTemporaryCredentials).
 */
export async function uploadBufferToS3(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  await s3client.send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function getObjectBuffer(filePath: string): Promise<Buffer> {
  const response = await s3client.send(
    new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_BUCKET_NAME,
      Key: filePath,
    }),
  );
  if (!response.Body) {
    throw new InternalServerErrorException('Empty S3 object body');
  }
  const bytes = await response.Body.transformToByteArray();
  return Buffer.from(bytes);
}

export async function deleteFile(media: MediaModel) {
  const command = new DeleteObjectCommand({
    Bucket: process.env.S3_BUCKET_BUCKET_NAME,
    Key: media.filePath,
  });

  try {
    await s3client.send(command);
  } catch (error) {
    throw new InternalServerErrorException(`Failed to delete file: ${error}`);
  }
}

export async function deleteMultipleFiles(mediaList: MediaModel[]) {
  const command = new DeleteObjectsCommand({
    Bucket: process.env.S3_BUCKET_BUCKET_NAME,
    Delete: {
      Objects: mediaList.map((media) => ({ Key: media.filePath })),
    },
  });

  try {
    const response = await s3client.send(command);
    return response;
  } catch (error: any) {
    throw new InternalServerErrorException(
      `Bulk deletion failed: ${error?.message ?? error}`,
    );
  }
}

export async function checkFileExists(filePath: string): Promise<void> {
  try {
    await s3client.send(
      new HeadObjectCommand({
        Bucket: process.env.S3_BUCKET_BUCKET_NAME,
        Key: filePath,
      }),
    );
  } catch (error) {
    throw new BadRequestException(
      'File was not successfully uploaded to storage',
      error,
    );
  }
}
