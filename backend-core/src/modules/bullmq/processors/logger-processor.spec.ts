import { Test, TestingModule } from '@nestjs/testing';
import { Job } from 'bullmq';
import { LoggerProcessor } from './logger-processor';

describe('LoggerProcessor', () => {
  let processor: LoggerProcessor;
  let logSpy: jest.SpiedFunction<typeof console.log>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LoggerProcessor],
    }).compile();

    processor = module.get<LoggerProcessor>(LoggerProcessor);
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('should be defined', () => {
    expect(processor).toBeDefined();
  });

  it('should log the job id when process runs', async () => {
    const job = { id: 'test-job-1' } as Job;

    await processor.process(job);

    expect(logSpy).toHaveBeenCalledWith('Job Logger | test-job-1');
  });
});
