import {
  Body,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  PropertyMarketContextDocumentModel,
  PropertyMarketContextDocumentStatusEnum,
} from './entities/property-market-context-document.entity';
import { Brackets, ILike, In, Repository } from 'typeorm';
import { MediaModel } from '../media/entities/media.entity';
import {
  DeleteMultiMarketContextDocumentRequest,
  MarketContextDocumentListingRequest,
  MarketContextDocumentListingSortBy,
  ProcessMarketContextDocumentUploadDTO,
} from './dtos/market-context-document.request';
import { SortDirection } from 'src/modules/base/base.request';
import {
  ProcessMarketContextDocumentUploadResponseDTO,
  ProcessUploadListFailedItemDTO,
  ProcessUploadListResponseDTO,
  ProcessUploadListSuccessItemDTO,
} from './dtos/market-context-document.response';
import { MediaService } from '../media/media.service';
import axios, { type AxiosError, isAxiosError } from 'axios';
import { AppEnv } from 'src/helpers/env.helper';
import {
  MapToGetMarketContextDocumentResponse,
  MapToMarketContextDocumentListing,
  MapToMarketContextDocumentListingWithPaginationResponse,
} from 'src/helpers/mappers/property-market-context-document.mapper';
import { deliveryRangeFromFilters } from 'src/helpers/client-listing.helper';
import { getPresignedUrl } from 'src/helpers/S3.helper';
import { MediaStatusEnum } from '../media/entities/media.entity';

const KB_ERROR_BODY_MAX_LEN = 500;

function truncateKnowledgeBaseText(
  text: string,
  max = KB_ERROR_BODY_MAX_LEN,
): string {
  const t = text.trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

/** FastAPI / Pydantic `detail[]` item → short line (loc + msg). */
function formatKbValidationItem(item: unknown): string {
  if (typeof item === 'string') return item.trim();
  if (!item || typeof item !== 'object') return '';
  const o = item as Record<string, unknown>;
  const msg =
    typeof o.msg === 'string'
      ? o.msg.trim()
      : typeof o.message === 'string'
        ? o.message.trim()
        : '';
  const loc = Array.isArray(o.loc)
    ? (o.loc as unknown[])
        .filter((x): x is string => typeof x === 'string')
        .join(' · ')
    : '';
  if (msg && loc) return `${loc}: ${msg}`;
  if (msg) return msg;
  return '';
}

/**
 * Prefer a human-readable line from an axios `response.data` body (JSON or text).
 * Covers: `{ message }`, FastAPI `{ detail: string | [...] }`, RFC 7807 `title`/`detail`,
 * nested `{ error: { message } }`, and falls back to JSON of the object.
 */
function messageFromKnowledgeBaseResponseData(data: unknown): string | null {
  if (data === undefined || data === null) return null;

  if (typeof data === 'string') {
    const t = data.trim();
    if (!t) return null;
    if (t.startsWith('<')) {
      return truncateKnowledgeBaseText('[HTML error body from upstream]', 120);
    }
    return truncateKnowledgeBaseText(t);
  }

  if (typeof data !== 'object' || Buffer.isBuffer(data)) return null;
  const o = data as Record<string, unknown>;

  if (typeof o.message === 'string' && o.message.trim()) {
    return o.message.trim();
  }

  /** OAuth-style / nested error */
  if (o.error && typeof o.error === 'object' && !Array.isArray(o.error)) {
    const nested = messageFromKnowledgeBaseResponseData(o.error);
    if (nested) return nested;
  }
  if (typeof o.error === 'string' && o.error.trim()) {
    return o.error.trim();
  }

  /** RFC 7807 Problem Details */
  if (typeof o.title === 'string' && o.title.trim()) {
    const title = o.title.trim();
    if (typeof o.detail === 'string' && o.detail.trim()) {
      return `${title}: ${o.detail.trim()}`;
    }
    return title;
  }

  if (typeof o.detail === 'string' && o.detail.trim()) {
    return o.detail.trim();
  }

  if (Array.isArray(o.detail)) {
    const parts = o.detail
      .map(formatKbValidationItem)
      .filter((s) => s.length > 0);
    if (parts.length) return parts.join('; ');
  }

  if (
    o.detail !== undefined &&
    typeof o.detail !== 'string' &&
    !Array.isArray(o.detail)
  ) {
    try {
      return JSON.stringify(o.detail);
    } catch {
      return '[unserializable detail]';
    }
  }

  if (Array.isArray(o.errors)) {
    const parts = o.errors
      .map(formatKbValidationItem)
      .filter((s) => s.length > 0);
    if (parts.length) return parts.join('; ');
  }

  const keys = Object.keys(o);
  if (keys.length > 0) {
    try {
      return truncateKnowledgeBaseText(JSON.stringify(data));
    } catch {
      return 'Invalid error payload from knowledge base.';
    }
  }

  return null;
}

/**
 * FastAPI / axios error bodies often omit top-level `message`.
 * Always return a non-empty string so Nest `HttpException(msg)` and Copilot show a useful line.
 */
function messageFromKnowledgeBaseAxiosError(
  error: AxiosError,
  baseUrl: string,
): string {
  const httpStatus = error.response?.status;
  const fromBody = messageFromKnowledgeBaseResponseData(error.response?.data);
  if (fromBody) return fromBody;

  const code = error.code;
  const axiosMsg = error.message?.trim();

  if (!error.response) {
    const hint =
      code === 'ECONNREFUSED'
        ? `Nothing is accepting connections — start the knowledge-base / AI service or fix BACKEND_AI_BASE_URL (tried ${baseUrl}).`
        : code === 'ENOTFOUND'
          ? `Host not found — check BACKEND_AI_BASE_URL (tried ${baseUrl}).`
          : code === 'ECONNABORTED' || code === 'ETIMEDOUT'
            ? `Request timed out — ${baseUrl} did not respond in time.`
            : `No HTTP response from ${baseUrl}.`;
    const combined = [axiosMsg, hint].filter(Boolean).join(' ').trim();
    return combined || hint;
  }

  const statusHint =
    httpStatus === 502 || httpStatus === 503 || httpStatus === 504
      ? `Upstream returned HTTP ${httpStatus} — the service at ${baseUrl} may be down or misconfigured.`
      : httpStatus === 404
        ? `HTTP 404 — knowledge-base path not found at ${baseUrl} (check BACKEND_AI_BASE_URL and service routes).`
        : httpStatus
          ? `HTTP ${httpStatus} from knowledge base at ${baseUrl}.`
          : `Unexpected response from knowledge base at ${baseUrl}.`;

  const combined = [axiosMsg, statusHint].filter(Boolean).join(' ').trim();
  return combined || statusHint || 'Knowledge base service request failed.';
}

function extractProcessUploadErrorMessage(error: unknown): string {
  if (error instanceof HttpException) {
    const res = error.getResponse();
    if (typeof res === 'string') return res;
    if (typeof res === 'object' && res !== null && 'message' in res) {
      const msg = (res as { message?: unknown }).message;
      if (typeof msg === 'string') return msg;
      if (Array.isArray(msg)) return msg.join('; ');
    }
  }
  if (error instanceof Error) return error.message;
  return 'Unknown error';
}

@Injectable()
export class PropertyMarketContextDocumentService {
  private readonly logger = new Logger(
    PropertyMarketContextDocumentService.name,
  );
  private baseUrl: string;
  private x_api_key:string 


  constructor(
    @InjectRepository(PropertyMarketContextDocumentModel)
    private readonly _propertyMarketContextDocumentRepository: Repository<PropertyMarketContextDocumentModel>,
    @InjectRepository(MediaModel)
    private readonly _mediaModelRepository: Repository<MediaModel>,
    private readonly mediaService: MediaService,
  ) {
    this.baseUrl = AppEnv('BACKEND_AI_BASE_URL', 'http://localhost:8000');
    this.logger.log(
      `Knowledge base requests use BACKEND_AI_BASE_URL=${this.baseUrl} (POST /knowledge-base/ask). Copilot and POST /property-market-context-document/answer-query share this upstream.`,
    );
    this.x_api_key= AppEnv('X_API_KEY', '').trim();
  }

  

  async processUpload(
    @Body() body: ProcessMarketContextDocumentUploadDTO,
  ): Promise<ProcessMarketContextDocumentUploadResponseDTO> {
    const { mediaId } = body;

    await this.mediaService.uploadFinal(mediaId);

    const existingDocument =
      await this._propertyMarketContextDocumentRepository.findOne({
        where: { mediaId },
      });

    if (existingDocument) {
      return {
        skippedEmbeddingAndGraph: true,
        propertyMarketContextDocumentId: existingDocument.id,
        message:
          'Document already exists for this mediaId; ingestion was skipped.',
        mediaId,
      };
    }

    const media = await this.mediaService.getMediaById(mediaId);
    const filename = (media.meta?.name as string) ?? 'media';
    const filenameWithoutExt = filename.includes('.')
      ? filename.slice(0, filename.lastIndexOf('.'))
      : filename;
    const extension = media.meta?.extension ?? '';

    const sameNameCount =
      await this._propertyMarketContextDocumentRepository.count({
        where: { key: ILike(`${filenameWithoutExt}%`) },
      });

    let finalKey =
      sameNameCount > 0
        ? `${filenameWithoutExt} (${sameNameCount})`
        : filenameWithoutExt;
    finalKey += extension ? `.${extension}` : '';

    const newDocument = this._propertyMarketContextDocumentRepository.create({
      mediaId,
      propertyId: null,
      key: finalKey,
      status: PropertyMarketContextDocumentStatusEnum.ready_for_processing,
    });

    try {
      await this._propertyMarketContextDocumentRepository.save(newDocument);
    } catch (error) {
      throw new ConflictException();
    }

    newDocument.status = PropertyMarketContextDocumentStatusEnum.processing;
    await this._propertyMarketContextDocumentRepository.save(newDocument);

    try {
      const ingestResponse = await axios.post(
        `${this.baseUrl}/knowledge-base/ingest`,
        {
          preSignedUrl: media.url,
          fileName: finalKey,
          fileId: media.id,
        },
        { headers: { 'Content-Type': 'application/json','x-api-key': this.x_api_key }, timeout: 120_000 },
      );

      const kbFileId = ingestResponse.data?.file_id;
      this.logger.log(
        `Knowledge base ingestion completed: ${ingestResponse.data?.total_chunks ?? 0} chunks (file_id=${kbFileId})`,
      );

      // newDocument.key = kbFileId ?? mediaName;
      newDocument.status = PropertyMarketContextDocumentStatusEnum.completed;
      await this._propertyMarketContextDocumentRepository.save(newDocument);
    } catch (error) {
      this.logger.error('Knowledge base ingestion failed', error);
      newDocument.status = PropertyMarketContextDocumentStatusEnum.failed;
      await this._propertyMarketContextDocumentRepository.save(newDocument);

      if (isAxiosError(error)) {
        const status = error.response?.status ?? HttpStatus.BAD_GATEWAY;
        const detail = error.response?.data ?? error.message;
        throw new HttpException(
          { message: 'Knowledge base ingestion failed', detail },
          status,
        );
      }
      throw error;
    }

    return {
      skippedEmbeddingAndGraph: false,
      message: 'Document ingested into knowledge base successfully.',
      propertyMarketContextDocumentId: newDocument.id,
      mediaId,
    };
  }

  async processUploadList(
    items: ProcessMarketContextDocumentUploadDTO[],
  ): Promise<ProcessUploadListResponseDTO> {
    const successResults: ProcessUploadListSuccessItemDTO[] = [];
    const failedResults: ProcessUploadListFailedItemDTO[] = [];

    for (const item of items) {
      try {
        const data = await this.processUpload(item);
        const row: ProcessUploadListSuccessItemDTO = {
          mediaId: data.mediaId,
          propertyMarketContextDocumentId: data.propertyMarketContextDocumentId,
          skippedEmbeddingAndGraph: data.skippedEmbeddingAndGraph,
        };
        if (data.message !== undefined) row.message = data.message;
        successResults.push(row);
      } catch (error: unknown) {
        const doc = await this._propertyMarketContextDocumentRepository.findOne(
          {
            where: { mediaId: item.mediaId },
          },
        );
        const failed: ProcessUploadListFailedItemDTO = {
          mediaId: item.mediaId,
          error: extractProcessUploadErrorMessage(error),
        };
        if (doc) failed.propertyMarketContextDocumentId = doc.id;
        failedResults.push(failed);
      }
    }

    const failedFilenames: string[] = [];
    for (const failed of failedResults) {
      failedFilenames.push(
        await this.resolveFilenameForFailedUpload(failed.mediaId),
      );
    }

    const errorMessage =
      failedResults.length === 0
        ? null
        : `Processing failed for: ${failedFilenames.join(', ')}`;

    return {
      successCount: successResults.length,
      failedCount: failedResults.length,
      errorMessage,
      successResults,
      failedResults,
    };
  }

  /**
   * Filename for aggregate `errorMessage` (best-effort via media row).
   */
  private async resolveFilenameForFailedUpload(
    mediaId: number,
  ): Promise<string> {
    try {
      const media = await this.mediaService.getMediaById(mediaId);
      return (media.meta?.name as string) ?? 'media';
    } catch {
      return `media-${mediaId}`;
    }
  }

  async retryFailedDocument(
    documentId: number,
  ): Promise<ProcessMarketContextDocumentUploadResponseDTO> {
    const document =
      await this._propertyMarketContextDocumentRepository.findOne({
        where: { id: documentId },
      });

    if (!document) {
      throw new NotFoundException(
        'Property market context document not found.',
      );
    }
    if (document.status !== PropertyMarketContextDocumentStatusEnum.failed) {
      throw new NotFoundException('Document is not in failed status.');
    }

    const media = await this.mediaService.getMediaById(document.mediaId);
    const finalKey = document.key ?? `media-${document.mediaId}`;

    document.status = PropertyMarketContextDocumentStatusEnum.processing;
    await this._propertyMarketContextDocumentRepository.save(document);

    try {
      const ingestResponse = await axios.post(
        `${this.baseUrl}/knowledge-base/ingest`,
        {
          preSignedUrl: media.url,
          fileName: finalKey,
          fileId: media.id,
        },
        { headers: { 'Content-Type': 'application/json' ,'x-api-key': this.x_api_key}, timeout: 120_000 },
      );

      this.logger.log(
        `Knowledge base ingestion completed (retry): ${ingestResponse.data?.total_chunks ?? 0} chunks (file_id=${ingestResponse.data?.file_id})`,
      );

      document.status = PropertyMarketContextDocumentStatusEnum.completed;
      await this._propertyMarketContextDocumentRepository.save(document);
    } catch (error) {
      this.logger.error('Knowledge base ingestion failed (retry)', error);
      document.status = PropertyMarketContextDocumentStatusEnum.failed;
      await this._propertyMarketContextDocumentRepository.save(document);

      if (isAxiosError(error)) {
        const status = error.response?.status ?? HttpStatus.BAD_GATEWAY;
        const msg = messageFromKnowledgeBaseAxiosError(error, this.baseUrl);
        throw new HttpException(msg, status);
      }
      throw error;
    }

    return {
      skippedEmbeddingAndGraph: false,
      message: 'Document ingested into knowledge base successfully.',
      propertyMarketContextDocumentId: document.id,
      mediaId: document.mediaId,
    };
  }

  async getDocumentStatusBatch(documentIds: number[]): Promise<
    Array<{
      id: number;
      status: PropertyMarketContextDocumentStatusEnum;
      key: string | null;
    }>
  > {
    if (documentIds.length === 0) {
      return [];
    }

    const docs = await this._propertyMarketContextDocumentRepository.find({
      where: { id: In(documentIds) },
    });

    return docs.map((d) => ({
      id: d.id,
      status: d.status,
      key: d.key ?? null,
    }));
  }

  async documentListing(payload: MarketContextDocumentListingRequest) {
    const { page, size, search, status } = payload;

    const range = deliveryRangeFromFilters(payload.filters);

    const listingQueryBuilder =
      this._propertyMarketContextDocumentRepository.createQueryBuilder('pmcd');

    listingQueryBuilder
      .innerJoinAndSelect('pmcd.media', 'm')
      .where('pmcd.deletedAt IS NULL')
      .andWhere('m.deletedAt IS NULL');

    if (status) {
      listingQueryBuilder.andWhere('pmcd.status = :status', { status });
    }

    if (search) {
      listingQueryBuilder.andWhere(`COALESCE(pmcd.key, '') ILIKE :search`, {
        search: `%${search}%`,
      });
    }

    if (range) {
      listingQueryBuilder
        .andWhere('pmcd.createdAt >= :rangeStart', { rangeStart: range.start })
        .andWhere('pmcd.createdAt <= :rangeEnd', { rangeEnd: range.end });
    }

    const sortColumnMap: Record<MarketContextDocumentListingSortBy, string> = {
      [MarketContextDocumentListingSortBy.ID]: 'pmcd.id',
      [MarketContextDocumentListingSortBy.CREATED_AT]: 'pmcd.createdAt',
      [MarketContextDocumentListingSortBy.UPDATED_AT]: 'pmcd.updatedAt',
    };
    const sortColumn =
      sortColumnMap[
        payload.sortBy ?? MarketContextDocumentListingSortBy.CREATED_AT
      ];
    const sortDir: 'ASC' | 'DESC' =
      payload.sortOrder === SortDirection.ASC ? 'ASC' : 'DESC';

    listingQueryBuilder.orderBy(sortColumn, sortDir);

    const skip = (page - 1) * size;
    listingQueryBuilder.skip(skip).take(size);

    const [result, total] = await listingQueryBuilder.getManyAndCount();
    const data = await MapToMarketContextDocumentListing(result);

    return await MapToMarketContextDocumentListingWithPaginationResponse(
      data,
      total,
      page,
      size,
    );
  }

  async getById(id: number) {
    const propDocument =
      await this._propertyMarketContextDocumentRepository.findOne({
        where: { id },
        relations: { media: true },
      });
    if (!propDocument) {
      throw new NotFoundException(
        'Property market context document not found.',
      );
    }
    const data = await MapToGetMarketContextDocumentResponse(propDocument);
    return data;
  }

  async documentDelete(id: number) {
    const propertyDocument =
      await this._propertyMarketContextDocumentRepository.findOne({
        where: { id },
      });

    if (!propertyDocument) {
      throw new NotFoundException(
        'Market Context Document not found to delete!',
      );
    }

    if (propertyDocument.mediaId) {
      try {
        await axios.delete(
          `${this.baseUrl}/knowledge-base/documents/${propertyDocument.mediaId}`,
          {
            headers: { 'Content-Type': 'application/json','x-api-key': this.x_api_key },
            timeout: 30_000,
          },
        );
      } catch (error) {
        this.logger.warn(
          `Failed to delete chunks from knowledge base for mediaId=${propertyDocument.mediaId}: ${error}`,
        );
      }
    } else {
      this.logger.warn(
        `Property Market Context Document with id=${id} has no associated mediaId for knowledge base cleanup.`,
      );
    }

    await this.mediaService.markForDeletionById(propertyDocument.mediaId);
    await this._propertyMarketContextDocumentRepository.softDelete({
      id: propertyDocument.id,
    });
  }

  /**
   * Adds presigned `url` / `document_url` on each source when `file_id` matches an active `Media` row
   * (same id as KB ingest `fileId`).
   */
  private async enrichKnowledgeBaseAskSourcesWithUrls(
    data: unknown,
  ): Promise<void> {
    if (!data || typeof data !== 'object') return;
    const sources = (data as Record<string, unknown>).sources;
    if (!Array.isArray(sources)) return;

    for (const row of sources) {
      if (!row || typeof row !== 'object') continue;
      const o = row as Record<string, unknown>;
      const hasUrl =
        typeof o.url === 'string' && /^https?:\/\//i.test(o.url.trim());
      if (hasUrl) continue;

      const rawId = o.file_id ?? o.fileId;
      const idNum =
        typeof rawId === 'number' && Number.isFinite(rawId)
          ? rawId
          : typeof rawId === 'string'
            ? parseInt(rawId.trim(), 10)
            : NaN;
      const hasFileId = Number.isFinite(idNum) && idNum > 0;
      let media: MediaModel | null = null;

      if (hasFileId) {
        media = await this._mediaModelRepository.findOne({
          where: { id: idNum, mediaStatus: MediaStatusEnum.active },
        });
      }

      /**
       * Fallback: some KB backends return `documentName` but not `file_id`.
       * Try to resolve the active Media row by filename so we can presign a link.
       */
      if (!media) {
        const docNameRaw =
          typeof o.documentName === 'string' ? o.documentName.trim() : '';
        if (docNameRaw) {
          const safeName =
            docNameRaw.replace(/[^a-zA-Z0-9._-]/g, '_') || docNameRaw;
          const lastDot = safeName.lastIndexOf('.');
          const base = lastDot > 0 ? safeName.slice(0, lastDot) : safeName;
          const ext = lastDot > 0 ? safeName.slice(lastDot + 1) : '';
          const likePath = `%${safeName}`;

          media = await this._mediaModelRepository
            .createQueryBuilder('m')
            .where('m.mediaStatus = :st', { st: MediaStatusEnum.active })
            .andWhere(
              new Brackets((qb) => {
                qb.where('m.filePath ILIKE :likePath', { likePath });
                if (ext) {
                  qb.orWhere(
                    "(m.meta->>'name') ILIKE :base AND (m.meta->>'extension') ILIKE :ext",
                    { base, ext },
                  );
                } else {
                  qb.orWhere("(m.meta->>'name') ILIKE :base", { base });
                }
              }),
            )
            .orderBy('m.id', 'DESC')
            .getOne();
        }
      }

      if (!media) continue;

      try {
        const url = await getPresignedUrl(media);
        o.url = url;
        o.document_url = url;
      } catch (e) {
        this.logger.warn(
          `Could not presign document URL for knowledge-base source mediaId=${idNum}: ${e}`,
        );
      }
    }
  }

  async documentDeleteMulti(payload: DeleteMultiMarketContextDocumentRequest) {
    for (const documentId of payload.documentIds) {
      await this.documentDelete(documentId);
    }
  }

  async answerQuery(userQuery: string): Promise<unknown> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/knowledge-base/ask`,
        { query: userQuery },
        { headers: { 'Content-Type': 'application/json','x-api-key': this.x_api_key }, timeout: 60_000 },
      );
      const data = response.data;
      await this.enrichKnowledgeBaseAskSourcesWithUrls(data);
      return data;
    } catch (error) {
      if (isAxiosError(error)) {
        const status = error.response?.status ?? HttpStatus.BAD_GATEWAY;
        const msg = messageFromKnowledgeBaseAxiosError(error, this.baseUrl);
        this.logger.warn(
          `Knowledge base POST ${this.baseUrl}/knowledge-base/ask failed — http=${error.response?.status ?? 'none'} code=${error.code ?? 'n/a'}: ${msg}`,
        );
        /** String body so Nest sets `Error.message` (object-only FastAPI bodies do not). */
        throw new HttpException(msg, status);
      }
      throw error;
    }
  }
}
