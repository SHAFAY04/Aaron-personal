import { Test, TestingModule } from '@nestjs/testing';
import { WebsearchService } from './websearch.service';

describe('WebsearchService', () => {
  let service: WebsearchService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WebsearchService],
    }).compile();

    service = module.get<WebsearchService>(WebsearchService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
