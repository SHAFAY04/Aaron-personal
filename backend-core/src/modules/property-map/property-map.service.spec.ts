import { Test, TestingModule } from '@nestjs/testing';
import { PropertyMapService } from './property-map.service';

describe('PropertyMapService', () => {
  let service: PropertyMapService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PropertyMapService],
    }).compile();

    service = module.get<PropertyMapService>(PropertyMapService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
