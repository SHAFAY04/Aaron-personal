import { Test, TestingModule } from '@nestjs/testing';
import { WebsearchController } from './websearch.controller';

describe('WebsearchController', () => {
  let controller: WebsearchController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WebsearchController],
    }).compile();

    controller = module.get<WebsearchController>(WebsearchController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
