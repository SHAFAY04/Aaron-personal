import { Test, TestingModule } from '@nestjs/testing';
import { PropertyMapController } from './property-map.controller';

describe('PropertyMapController', () => {
  let controller: PropertyMapController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PropertyMapController],
    }).compile();

    controller = module.get<PropertyMapController>(PropertyMapController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
