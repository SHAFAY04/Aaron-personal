import { Test, TestingModule } from '@nestjs/testing';
import { PropertyMarketContextDocumentController } from './property-market-context-document.controller';
import { PropertyMarketContextDocumentService } from './property-market-context-document.service';

describe('PropertyMarketContextDocumentController', () => {
  let controller: PropertyMarketContextDocumentController;
  let service: jest.Mocked<
    Pick<
      PropertyMarketContextDocumentService,
      | 'processUpload'
      | 'processUploadList'
      | 'documentListing'
      | 'getById'
      | 'documentDelete'
      | 'answerQuery'
      | 'getDocumentStatusBatch'
      | 'retryFailedDocument'
    >
  >;

  beforeEach(async () => {
    service = {
      processUpload: jest.fn().mockResolvedValue({}),
      processUploadList: jest.fn().mockResolvedValue({
        successCount: 0,
        failedCount: 0,
        errorMessage: null,
        successResults: [],
        failedResults: [],
      }),
      documentListing: jest
        .fn()
        .mockResolvedValue({
          data: [],
          total: 0,
          currentPage: 1,
          pageSize: 10,
        }),
      getById: jest.fn().mockResolvedValue({}),
      documentDelete: jest.fn().mockResolvedValue(undefined),
      answerQuery: jest.fn().mockResolvedValue({ answer: 'ok' }),
      getDocumentStatusBatch: jest.fn().mockResolvedValue([]),
      retryFailedDocument: jest.fn().mockResolvedValue({}),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PropertyMarketContextDocumentController],
      providers: [
        { provide: PropertyMarketContextDocumentService, useValue: service },
      ],
    }).compile();

    controller = module.get(PropertyMarketContextDocumentController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('processUpload delegates to service', async () => {
    const body = { mediaId: 1, propertyId: 2 };
    await controller.processUpload(body);
    expect(service.processUpload).toHaveBeenCalledWith(body);
  });

  it('processUploadList passes items', async () => {
    const body = { items: [{ mediaId: 1, propertyId: 2 }] };
    await controller.processUploadList(body);
    expect(service.processUploadList).toHaveBeenCalledWith(body.items);
  });

  it('answerQuery passes userQuery to service', async () => {
    const body = { userQuery: 'What are the comps?' };
    await controller.answerQuery(body);
    expect(service.answerQuery).toHaveBeenCalledWith('What are the comps?');
  });

  it('documentStatusBatch passes documentIds to service', async () => {
    const body = { documentIds: [1, 2] };
    await controller.documentStatusBatch(body);
    expect(service.getDocumentStatusBatch).toHaveBeenCalledWith(body.documentIds);
  });

  it('retryFailedDocument passes documentId to service', async () => {
    await controller.retryFailedDocument(9);
    expect(service.retryFailedDocument).toHaveBeenCalledWith(9);
  });

  it('documentListing passes listing payload to service', async () => {
    const body = {
      page: 1,
      size: 10,
      search: 'oak',
      status: 20,
      filters: { startDate: '2026-04-01', endDate: '2026-04-05' },
    };
    await controller.documentListing(body);
    expect(service.documentListing).toHaveBeenCalledWith(body);
  });
});
