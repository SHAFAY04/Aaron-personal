import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import axios, { isAxiosError } from 'axios';
import { PropertyMarketContextDocumentService } from './property-market-context-document.service';
import {
  PropertyMarketContextDocumentModel,
  PropertyMarketContextDocumentStatusEnum,
} from './entities/property-market-context-document.entity';
import { MediaModel } from '../media/entities/media.entity';
import { MediaService } from '../media/media.service';
import {
  MapToMarketContextDocumentListing,
  MapToMarketContextDocumentListingWithPaginationResponse,
} from 'src/helpers/mappers/property-market-context-document.mapper';
import { deliveryRangeFromFilters } from 'src/helpers/client-listing.helper';

jest.mock('axios');

const mockedAxios = axios as jest.Mocked<typeof axios>;
// eslint-disable-next-line @typescript-eslint/unbound-method
const axiosPostMock = mockedAxios.post as jest.MockedFunction<
  typeof mockedAxios.post
>;
const mockedIsAxiosError = isAxiosError as jest.MockedFunction<
  typeof isAxiosError
>;

jest.mock(
  'src/helpers/mappers/property-market-context-document.mapper',
  () => ({
    MapToGetMarketContextDocumentResponse: jest.fn(),
    MapToMarketContextDocumentListing: jest.fn(),
    MapToMarketContextDocumentListingWithPaginationResponse: jest.fn(),
  }),
);

jest.mock('src/helpers/client-listing.helper', () => ({
  deliveryRangeFromFilters: jest.fn(),
}));

describe('PropertyMarketContextDocumentService', () => {
  let service: PropertyMarketContextDocumentService;
  let mediaService: { uploadFinal: jest.Mock; getMediaById: jest.Mock };
  let docRepo: {
    createQueryBuilder: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    softDelete: jest.Mock;
    count: jest.Mock;
  };

  const mockedMapToListing = jest.mocked(MapToMarketContextDocumentListing);
  const mockedMapToPaginated = jest.mocked(
    MapToMarketContextDocumentListingWithPaginationResponse,
  );
  const mockedDeliveryRange = jest.mocked(deliveryRangeFromFilters);

  beforeEach(async () => {
    docRepo = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      softDelete: jest.fn(),
      count: jest.fn(),
    };

    mediaService = {
      uploadFinal: jest.fn().mockResolvedValue(undefined),
      getMediaById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyMarketContextDocumentService,
        {
          provide: getRepositoryToken(PropertyMarketContextDocumentModel),
          useValue: docRepo,
        },
        {
          provide: getRepositoryToken(MediaModel),
          useValue: { findOne: jest.fn() },
        },
        { provide: MediaService, useValue: mediaService },
      ],
    }).compile();

    service = module.get(PropertyMarketContextDocumentService);
    jest.clearAllMocks();
    mockedIsAxiosError.mockReturnValue(false);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('documentListing applies createdAt range filters when filters are provided', async () => {
    const range = {
      start: new Date('2026-04-01T00:00:00.000Z'),
      end: new Date('2026-04-05T23:59:59.999Z'),
    };
    mockedDeliveryRange.mockReturnValue(range);

    const rawRows = [
      { id: 10, createdAt: new Date('2026-04-03T12:00:00.000Z') },
    ];
    const mappedRows = [
      {
        id: 10,
        key: 'doc-key',
        status: 20,
        createdAt: new Date('2026-04-03T12:00:00.000Z'),
        media: { id: 7 },
      },
    ];
    const paged = {
      data: mappedRows,
      total: 1,
      currentPage: 1,
      pageSize: 10,
      hasPrevPage: false,
      hasNextPage: false,
    };

    const qb = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([rawRows, 1]),
    };

    docRepo.createQueryBuilder.mockReturnValue(qb);
    mockedMapToListing.mockResolvedValue(mappedRows as never);
    mockedMapToPaginated.mockResolvedValue(paged as never);

    const payload = {
      page: 1,
      size: 10,
      search: 'market',
      status: 20,
      filters: { startDate: '2026-04-01', endDate: '2026-04-05' },
    };

    const result = await service.documentListing(payload as any);

    expect(mockedDeliveryRange).toHaveBeenCalledWith(payload.filters);
    expect(qb.andWhere).toHaveBeenCalledWith('pmcd.status = :status', {
      status: payload.status,
    });
    expect(qb.andWhere).toHaveBeenCalledWith(
      "COALESCE(pmcd.key, '') ILIKE :search",
      { search: '%market%' },
    );
    expect(qb.andWhere).toHaveBeenCalledWith('pmcd.createdAt >= :rangeStart', {
      rangeStart: range.start,
    });
    expect(qb.andWhere).toHaveBeenCalledWith('pmcd.createdAt <= :rangeEnd', {
      rangeEnd: range.end,
    });
    expect(mockedMapToListing).toHaveBeenCalledWith(rawRows);
    expect(mockedMapToPaginated).toHaveBeenCalledWith(mappedRows, 1, 1, 10);
    expect(result).toEqual(paged);
  });

  it('documentListing skips createdAt range filters when no filters are provided', async () => {
    mockedDeliveryRange.mockReturnValue(undefined);

    const rawRows: any[] = [];
    const mappedRows: any[] = [];
    const paged = {
      data: mappedRows,
      total: 0,
      currentPage: 2,
      pageSize: 5,
      hasPrevPage: true,
      hasNextPage: false,
    };

    const qb = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([rawRows, 0]),
    };

    docRepo.createQueryBuilder.mockReturnValue(qb);
    mockedMapToListing.mockResolvedValue(mappedRows as never);
    mockedMapToPaginated.mockResolvedValue(paged as never);

    const payload = { page: 2, size: 5 };
    const result = await service.documentListing(payload as any);

    expect(mockedDeliveryRange).toHaveBeenCalledWith(undefined);
    expect(qb.andWhere).not.toHaveBeenCalledWith(
      'pmcd.createdAt >= :rangeStart',
      expect.anything(),
    );
    expect(qb.andWhere).not.toHaveBeenCalledWith(
      'pmcd.createdAt <= :rangeEnd',
      expect.anything(),
    );
    expect(result).toEqual(paged);
  });

  // ─── processUpload ────────────────────────────────────────────────────────

  describe('processUpload', () => {
    const mediaId = 42;
    const baseBody = { mediaId };

    function makeMedia(name: string, extension: string) {
      return {
        id: mediaId,
        url: 'https://s3.example.com/file',
        meta: { name, extension },
      };
    }

    it('returns skipped response when document already exists for mediaId', async () => {
      const existingDoc = { id: 99, mediaId };
      docRepo.findOne.mockResolvedValue(existingDoc);

      const result = await service.processUpload(baseBody as any);

      expect(result).toEqual({
        skippedEmbeddingAndGraph: true,
        propertyMarketContextDocumentId: 99,
        message:
          'Document already exists for this mediaId; ingestion was skipped.',
        mediaId,
      });
      expect(docRepo.count).not.toHaveBeenCalled();
      expect(docRepo.create).not.toHaveBeenCalled();
    });

    it('builds key without count suffix when no existing docs share the name', async () => {
      docRepo.findOne.mockResolvedValue(null);
      mediaService.getMediaById.mockResolvedValue(makeMedia('report', 'pdf'));
      docRepo.count.mockResolvedValue(0);
      const savedDoc = { id: 10 };
      docRepo.create.mockReturnValue(savedDoc);
      docRepo.save.mockResolvedValue(savedDoc);
      axiosPostMock.mockResolvedValue({ data: { total_chunks: 5 } });

      const result = await service.processUpload(baseBody as any);

      expect(docRepo.count).toHaveBeenCalledWith({
        where: { key: expect.anything() },
      });
      expect(docRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'report.pdf', mediaId }),
      );
      expect(result).toMatchObject({
        skippedEmbeddingAndGraph: false,
        mediaId,
        propertyMarketContextDocumentId: 10,
      });
    });

    it('appends (N) before the extension when N existing docs share the same name', async () => {
      docRepo.findOne.mockResolvedValue(null);
      mediaService.getMediaById.mockResolvedValue(makeMedia('report', 'pdf'));
      docRepo.count.mockResolvedValue(3);
      const savedDoc = { id: 11 };
      docRepo.create.mockReturnValue(savedDoc);
      docRepo.save.mockResolvedValue(savedDoc);
      axiosPostMock.mockResolvedValue({ data: { total_chunks: 2 } });

      await service.processUpload(baseBody as any);

      expect(docRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'report (3).pdf', mediaId }),
      );
    });

    it('builds key without extension when extension is empty', async () => {
      docRepo.findOne.mockResolvedValue(null);
      mediaService.getMediaById.mockResolvedValue(makeMedia('notes', ''));
      docRepo.count.mockResolvedValue(0);
      const savedDoc = { id: 12 };
      docRepo.create.mockReturnValue(savedDoc);
      docRepo.save.mockResolvedValue(savedDoc);
      axiosPostMock.mockResolvedValue({ data: {} });

      await service.processUpload(baseBody as any);

      expect(docRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'notes', mediaId }),
      );
    });

    it('strips dot-extension from meta.name before building filenameWithoutExt', async () => {
      docRepo.findOne.mockResolvedValue(null);
      // name already contains extension (e.g. uploaded as "report.pdf")
      mediaService.getMediaById.mockResolvedValue(
        makeMedia('report.pdf', 'pdf'),
      );
      docRepo.count.mockResolvedValue(1);
      const savedDoc = { id: 13 };
      docRepo.create.mockReturnValue(savedDoc);
      docRepo.save.mockResolvedValue(savedDoc);
      axiosPostMock.mockResolvedValue({ data: {} });

      await service.processUpload(baseBody as any);

      expect(docRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'report (1).pdf', mediaId }),
      );
    });

    it('passes the final key as fileName in the knowledge-base ingest call', async () => {
      docRepo.findOne.mockResolvedValue(null);
      mediaService.getMediaById.mockResolvedValue(makeMedia('summary', 'docx'));
      docRepo.count.mockResolvedValue(2);
      const savedDoc = { id: 14 };
      docRepo.create.mockReturnValue(savedDoc);
      docRepo.save.mockResolvedValue(savedDoc);
      axiosPostMock.mockResolvedValue({ data: {} });

      await service.processUpload(baseBody as any);

      expect(axiosPostMock).toHaveBeenCalledWith(
        expect.stringContaining('/knowledge-base/ingest'),
        expect.objectContaining({ fileName: 'summary (2).docx' }),
        expect.anything(),
      );
    });

    it('sets status to failed when knowledge-base ingest fails', async () => {
      docRepo.findOne.mockResolvedValue(null);
      mediaService.getMediaById.mockResolvedValue(makeMedia('report', 'pdf'));
      docRepo.count.mockResolvedValue(0);
      const savedDoc = {
        id: 10,
        mediaId,
        status: PropertyMarketContextDocumentStatusEnum.ready_for_processing,
      };
      docRepo.create.mockReturnValue(savedDoc);
      docRepo.save.mockImplementation((d) => Promise.resolve(d));
      mockedIsAxiosError.mockReturnValue(true);
      axiosPostMock.mockRejectedValue({
        response: { status: 502, data: { detail: 'upstream error' } },
        message: 'Request failed',
        isAxiosError: true,
      });

      await expect(service.processUpload(baseBody as any)).rejects.toBeDefined();

      expect(docRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: PropertyMarketContextDocumentStatusEnum.failed,
        }),
      );
    });
  });
});
