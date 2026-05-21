import { Job } from 'bullmq';
import { WebSearchProcessor } from './web-search-processor';

describe('WebSearchProcessor', () => {
  let processor: WebSearchProcessor;
  let websearchService: { searchPropertyDetailsOnline: jest.Mock };
  let logSpy: jest.SpiedFunction<typeof console.log>;

  beforeEach(() => {
    websearchService = {
      searchPropertyDetailsOnline: jest.fn().mockResolvedValue({}),
    };
    processor = new WebSearchProcessor(websearchService as any);
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('should call websearch service with property id', async () => {
    const job = { id: 'web-job-1', data: { propertyId: 123 } } as Job;

    await processor.process(job);

    expect(websearchService.searchPropertyDetailsOnline).toHaveBeenCalledWith(
      123,
    );
  });
});
