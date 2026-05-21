import { env } from "@/lib/env";
import { S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

type UploadProgressCallback = (info: {
  fileId: string;
  fileName: string;
  loaded: number;
  total: number;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
  error?: string;
}) => void;

interface STSCredentials {
  AccessKeyId: string;
  SecretAccessKey: string;
  SessionToken: string;
  Path: string;
}

interface UploadTracker {
  fileId: string;
  fileName: string;
  fileSize: number;
  path: string;
  loaded: number;
  total: number;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
  startTime: number;
  endTime?: number;
  error?: string;
  onProgress?: UploadProgressCallback | null;
}

const uploadTrackers = new Map<string, UploadTracker>();

export const uploadWithSTS = async (
  file: File,
  creds: STSCredentials,
  onProgress: UploadProgressCallback | null = null
) => {
  const fileId = generateFileId(file, creds.Path);

  const tracker: UploadTracker = {
    fileId,
    fileName: file.name,
    fileSize: file.size,
    path: creds.Path,
    loaded: 0,
    total: file.size,
    progress: 0,
    status: 'uploading',
    startTime: Date.now(),
    onProgress,
  };

  uploadTrackers.set(fileId, tracker);

  const s3ClientPayload = {
    region: "us-east-2",
    credentials: {
      accessKeyId: creds.AccessKeyId,
      secretAccessKey: creds.SecretAccessKey,
      sessionToken: creds.SessionToken,
    },
    forcePathStyle: true,
  };

  const s3 = new S3Client(s3ClientPayload);

  try {
    const parallelUpload = new Upload({
      client: s3,
      params: {
        Bucket: env.VITE_S3_BUCKET_NAME,
        Key: creds.Path,
        Body: file,
      },
      queueSize: 5,
      partSize: 25 * 1024 * 1024,
      leavePartsOnError: false,
    });

    parallelUpload.on("httpUploadProgress", (progressEvt) => {
      // progressEvt.total can be undefined; default to file size
      const total = progressEvt.total ?? file.size;
      const loaded = progressEvt.loaded ?? 0;
      const percent = Math.round((loaded / total) * 100);

      tracker.loaded = loaded;
      tracker.total = total;
      tracker.progress = percent;
      tracker.status = 'uploading';

      if (onProgress) {
        onProgress({
          fileId,
          fileName: file.name,
          loaded,
          total,
          progress: percent,
          status: 'uploading',
        });
      }
    });

    const result = await parallelUpload.done();

    tracker.status = 'completed';
    tracker.progress = 100;
    tracker.endTime = Date.now();

    if (onProgress) {
      onProgress({
        fileId,
        fileName: file.name,
        loaded: tracker.total,
        total: tracker.total,
        progress: 100,
        status: 'completed',
      });
    }

    return {
      success: true,
      fileId,
      fileName: file.name,
      path: creds.Path,
      result,
    };
  } catch (error: any) {
    tracker.status = 'error';
    tracker.error = error?.message;

    if (onProgress) {
      onProgress({
        fileId,
        fileName: file.name,
        loaded: tracker.loaded,
        total: tracker.total,
        progress: tracker.progress,
        status: 'error',
        error: error?.message,
      });
    }

    throw error;
  }
};

function generateFileId(file: File, path: string) {
  return `${file.name}_${file.size}_${path}_${Date.now()}`;
}

export const getUploadStatus = (fileId: string) => uploadTrackers.get(fileId);

export const getAllUploadStatuses = () => Array.from(uploadTrackers.values());

export const isUploadComplete = (fileId: string) =>
  uploadTrackers.get(fileId)?.status === 'completed';

export const isUploadFailed = (fileId: string) =>
  uploadTrackers.get(fileId)?.status === 'error';

export const getUploadProgress = (fileId: string) =>
  uploadTrackers.get(fileId)?.progress ?? 0;

export const cleanupCompletedUploads = () => {
  for (const [fileId, tracker] of uploadTrackers.entries()) {
    if (tracker.status === 'completed' || tracker.status === 'error') {
      uploadTrackers.delete(fileId);
    }
  }
};

export const removeUploadTracker = (fileId: string) => uploadTrackers.delete(fileId);
