import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PropertyComparableService } from './property-comparable.service';
import { PropertyComparableModel } from './entities/property-comparable.entity';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { RealestateapiService } from '../realestateapi/realestateapi.service';
import { PropertyHelperService } from '../property-helper/property-helper.service';

const mockRepository = () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
  softDelete: jest.fn(),
  createQueryBuilder: jest.fn(),
  update: jest.fn(),
  query: jest.fn(),
  create: jest.fn((x) => x),
});

describe('PropertyComparableService', () => {
  let service: PropertyComparableService;
  let comparableRepo: jest.Mocked<Repository<PropertyComparableModel>>;
  let propertyRepo: jest.Mocked<Repository<PropertyModel>>;
  let propertyViewRepo: jest.Mocked<Repository<PropertyViewModel>>;
  let realestateapiService: { comparableListing: jest.Mock };
  let propertyHelperService: { fetchPropertyDataV2: jest.Mock };

  beforeEach(async () => {
    realestateapiService = { comparableListing: jest.fn() };
    propertyHelperService = { fetchPropertyDataV2: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyComparableService,
        {
          provide: getRepositoryToken(PropertyComparableModel),
          useFactory: mockRepository,
        },
        { provide: getRepositoryToken(PropertyModel), useFactory: mockRepository },
        { provide: getRepositoryToken(PropertyViewModel), useFactory: mockRepository },
        { provide: RealestateapiService, useValue: realestateapiService },
        { provide: PropertyHelperService, useValue: propertyHelperService },
      ],
    }).compile();

    service = module.get(PropertyComparableService);
    comparableRepo = module.get(getRepositoryToken(PropertyComparableModel));
    propertyRepo = module.get(getRepositoryToken(PropertyModel));
    propertyViewRepo = module.get(getRepositoryToken(PropertyViewModel));
  });

  it('getComparableListingPropertyTypes applies LIMIT/OFFSET and optional ILIKE search', async () => {
    propertyRepo.query
      .mockResolvedValueOnce([{ total: 1 }])
      .mockResolvedValueOnce([{ type: 'OTHER' }] as any);

    const res = await service.getComparableListingPropertyTypes({
      page: 3,
      size: 10,
      search: 'oth',
    } as any);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(propertyRepo.query).toHaveBeenCalledTimes(2);
    const [totalSql, totalParams] = propertyRepo.query.mock.calls[0];
    expect(String(totalSql)).toContain('COUNT(*)::int AS total');
    expect(String(totalSql)).toContain('SELECT DISTINCT property_type AS type');
    expect(String(totalSql)).toContain('deleted_at IS NULL');
    expect(String(totalSql)).toContain('property_type ILIKE $1');
    expect(totalParams).toEqual(['%oth%']);

    const [pageSql, pageParams] = propertyRepo.query.mock.calls[1];
    expect(String(pageSql)).toContain('SELECT DISTINCT property_type AS type');
    expect(String(pageSql)).toContain('property_type ILIKE $1');
    expect(String(pageSql)).toContain('ORDER BY property_type');
    expect(String(pageSql)).toContain('LIMIT $2');
    expect(String(pageSql)).toContain('OFFSET $3');
    expect(pageParams).toEqual(['%oth%', 10, 20]);

    expect(res).toEqual(
      expect.objectContaining({
        data: ['OTHER'],
        total: 1,
        currentPage: 3,
        pageSize: 10,
        hasPrevPage: true,
        hasNextPage: false,
      }),
    );
  });

  it('getComparableListingPropertyTypes applies LIMIT/OFFSET without search', async () => {
    propertyRepo.query
      .mockResolvedValueOnce([{ total: 21 }])
      .mockResolvedValueOnce([{ type: 'B' }, { type: 'A' }] as any);

    const res = await service.getComparableListingPropertyTypes({
      page: 2,
      size: 10,
    } as any);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(propertyRepo.query).toHaveBeenCalledTimes(2);
    const [totalSql, totalParams] = propertyRepo.query.mock.calls[0];
    expect(String(totalSql)).toContain('COUNT(*)::int AS total');
    expect(String(totalSql)).not.toContain('ILIKE $1');
    expect(totalParams).toEqual([]);

    const [pageSql, pageParams] = propertyRepo.query.mock.calls[1];
    expect(String(pageSql)).toContain('ORDER BY property_type');
    expect(String(pageSql)).toContain('LIMIT $1');
    expect(String(pageSql)).toContain('OFFSET $2');
    expect(pageParams).toEqual([10, 10]);

    expect(res).toEqual(
      expect.objectContaining({
        data: ['A', 'B'], // service sorts defensively
        total: 21,
        currentPage: 2,
        pageSize: 10,
        hasPrevPage: true,
        hasNextPage: true,
      }),
    );
  });

  it('getComparableListing adds parcelBoundaries relation when includePolygon=true', async () => {
    propertyRepo.findOne.mockResolvedValue({
      id: 54,
      realEstatePropertyId: 999,
      propertyType: 'Office',
      propertyInfos: [
        {
          buildingSquareFeet: 0,
          latitude: 0,
          longitude: 0,
          address: { address: 'x' },
        },
      ],
      lastSalePrice: 0,
    } as any);
    comparableRepo.find.mockResolvedValue([] as any);
    realestateapiService.comparableListing.mockResolvedValue({ data: [] } as any);
    comparableRepo.save.mockResolvedValue([] as any);
    propertyViewRepo.update.mockResolvedValue({} as any);

    const res = await service.getComparableListing({
      propertyId: 54,
      includePolygon: true,
    } as any);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(propertyRepo.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 54 },
        relations: ['propertyInfos', 'parcelBoundaries'],
      }),
    );
    expect(res).toEqual([]);
  });

  it('getComparableListing does not add parcelBoundaries relation when includePolygon is falsy', async () => {
    propertyRepo.findOne.mockResolvedValue({
      id: 54,
      realEstatePropertyId: 999,
      propertyType: 'Office',
      propertyInfos: [
        {
          buildingSquareFeet: 0,
          latitude: 0,
          longitude: 0,
          address: { address: 'x' },
        },
      ],
      lastSalePrice: 0,
    } as any);
    comparableRepo.find.mockResolvedValue([] as any);
    realestateapiService.comparableListing.mockResolvedValue({ data: [] } as any);
    comparableRepo.save.mockResolvedValue([] as any);
    propertyViewRepo.update.mockResolvedValue({} as any);

    const res = await service.getComparableListing({
      propertyId: 54,
      includePolygon: false,
    } as any);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(propertyRepo.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 54 },
        relations: ['propertyInfos'],
      }),
    );
    expect(res).toEqual([]);
  });
});

