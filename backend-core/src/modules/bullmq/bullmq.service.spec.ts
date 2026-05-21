import { BullmqService } from './bullmq.service';

describe('BullmqService', () => {
  let service: BullmqService;
  let scraperQueue: { add: jest.Mock };
  let webSearchQueue: { add: jest.Mock };

  beforeEach(() => {
    const queueMock = {
      add: jest.fn(),
      obliterate: jest.fn(),
    } as any;
    scraperQueue = {
      add: jest.fn(),
    };
    webSearchQueue = {
      add: jest.fn(),
    };
    service = new BullmqService(
      queueMock,
      queueMock,
      queueMock,
      scraperQueue as any,
      webSearchQueue as any,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('enqueues scraper job with payload', async () => {
    scraperQueue.add.mockResolvedValue({ id: 'job-1' });
    await service.enqueueBackendAiScraperCall(55, 'washington', '123-456');

    expect(scraperQueue.add).toHaveBeenCalledWith(
      'backendai-scraper-job',
      { propertyId: 55, county: 'washington', apn: '123-456' },
      expect.objectContaining({
        attempts: 3,
        removeOnComplete: true,
      }),
    );
  });

  it('enqueues web-search job with property id', async () => {
    webSearchQueue.add.mockResolvedValue({ id: 'job-web-1' });
    await service.enqueueWebSearchCall(99);

    expect(webSearchQueue.add).toHaveBeenCalledWith(
      'web-search-job',
      { propertyId: 99 },
      expect.objectContaining({
        attempts: 3,
        removeOnComplete: true,
      }),
    );
  });
});
