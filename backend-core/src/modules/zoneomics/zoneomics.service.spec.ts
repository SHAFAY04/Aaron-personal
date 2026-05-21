import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import axios from 'axios';
import { ZoneomicsService } from './zoneomics.service';
import { ZoneomicsModel } from './entities/zoneomics.entity';
import { ZoneDetailsResponseDto } from './zoneomics.response';

jest.mock('axios');
jest.mock('src/helpers/env.helper', () => ({
  AppEnv: jest.fn((key: string) => {
    if (key === 'ZONEOMICS_API_BASE_URL') return 'https://api.zoneomics.test';
    if (key === 'ZONEOMICS_API_KEY') return 'test-api-key';
    return key;
  }),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;
// eslint-disable-next-line @typescript-eslint/unbound-method -- axios is jest-mocked; need stable ref to `get` for mock helpers
const axiosGetMock = mockedAxios.get as jest.MockedFunction<typeof mockedAxios.get>;

describe('ZoneomicsService', () => {
  let service: ZoneomicsService;
  let zoneomicsRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };

  const rawApiPayload = {
    lat: 33.81587526120813,
    lng: -118.38879348551833,
    zone_details: {
      zone_code: 'RMD',
      zone_name: 'Medium Density',
      zone_type: 'Residential',
      zone_sub_type: 'Multi Family',
      zone_guide: 'guide',
      link: 'https://example.com',
    },
    permitted_land_uses: { as_of_right: [], conditional_uses: [] },
    controls: {},
    parcels: [
      {
        boundary:
          'MULTIPOLYGON(((-118.3885946779748 33.81572775521742,-118.38877154531187 33.8156540921624,-118.38899230434183 33.81602274217243,-118.38888292423349 33.81606829719374,-118.38881540362907 33.816096433139116,-118.3885946779748 33.81572775521742)))',
      },
    ],
  };

  beforeEach(async () => {
    zoneomicsRepo = {
      findOne: jest.fn(),
      create: jest.fn((x) => x),
      save: jest.fn().mockResolvedValue(undefined),
    };
    axiosGetMock.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ZoneomicsService,
        { provide: getRepositoryToken(ZoneomicsModel), useValue: zoneomicsRepo },
      ],
    }).compile();

    service = module.get(ZoneomicsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getZoneDetails', () => {
    it('returns cached data without calling the API when a match exists', async () => {
      const cached: ZoneDetailsResponseDto = {
        lat: 1,
        lng: 2,
        zone_details: rawApiPayload.zone_details as ZoneDetailsResponseDto['zone_details'],
        permitted_land_uses: { as_of_right: [], conditional_uses: [] },
        controls: {} as ZoneDetailsResponseDto['controls'],
        parcels: [],
      };
      zoneomicsRepo.findOne.mockResolvedValue({ data: cached });

      const result = await service.getZoneDetails({ address: ' 123 Main St ' });

      expect(result).toEqual(cached);
      expect(axiosGetMock).not.toHaveBeenCalled();
      expect(zoneomicsRepo.save).not.toHaveBeenCalled();
    });

    it('fetches from Zoneomics, persists, and returns mapped data on cache miss', async () => {
      zoneomicsRepo.findOne.mockResolvedValue(null);
      axiosGetMock.mockResolvedValue({ data: { data: rawApiPayload } });

      const result = await service.getZoneDetails({
        address: '123 Main St',
        lat: 33.81,
        lng: -118.38,
        group_plu: true,
        replace_STF: false,
      });

      expect(axiosGetMock).toHaveBeenCalledWith(
        'https://api.zoneomics.test/zoneDetail',
        expect.objectContaining({
          params: expect.objectContaining({
            api_key: 'test-api-key',
            address: '123 Main St',
            lat: 33.81,
            lng: -118.38,
            group_plu: true,
            replace_STF: false,
            output_fields: 'parcels,geom,controls,gde-controls,plu',
          }),
        }),
      );
      expect(zoneomicsRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          address: '123 main st',
          latitude: result.lat,
          longitude: result.lng,
          rawData: expect.any(Object),
          data: expect.objectContaining({ lat: result.lat, lng: result.lng }),
        }),
      );
      expect(zoneomicsRepo.save).toHaveBeenCalled();
      expect(result.lat).toBe(rawApiPayload.lat);
      expect(result.lng).toBe(rawApiPayload.lng);
      expect(result.parcels).toHaveLength(1);
    });

    it('throws ConflictException when the API response has no data payload', async () => {
      zoneomicsRepo.findOne.mockResolvedValue(null);
      axiosGetMock.mockResolvedValue({ data: {} });

      await expect(service.getZoneDetails({ address: 'x' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws ConflictException when the HTTP client fails', async () => {
      zoneomicsRepo.findOne.mockResolvedValue(null);
      const err = Object.assign(new Error('network'), {
        response: { data: { message: 'upstream' } },
      });
      axiosGetMock.mockRejectedValue(err);

      await expect(service.getZoneDetails({ address: 'x' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('getPolygonVisualization', () => {
    it('returns leaflet polygons when parcels exist', async () => {
      const dto: ZoneDetailsResponseDto = {
        lat: rawApiPayload.lat,
        lng: rawApiPayload.lng,
        zone_details: rawApiPayload.zone_details as ZoneDetailsResponseDto['zone_details'],
        permitted_land_uses: { as_of_right: [], conditional_uses: [] },
        controls: {} as ZoneDetailsResponseDto['controls'],
        parcels: rawApiPayload.parcels.map((p) => ({ boundary: p.boundary })),
      };
      zoneomicsRepo.findOne.mockResolvedValue({ data: dto });

      const out = await service.getPolygonVisualization('123 Main St');

      expect(out.success).toBe(true);
      expect(out.count).toBe(1);
      expect(out.data[0].address).toBe('123 Main St');
      expect(out.data[0].zone).toBe('RMD');
      expect(Array.isArray(out.data[0].boundary)).toBe(true);
      expect(out.data[0].centroid).toEqual([dto.lat, dto.lng]);
    });

    it('throws NotFoundException when there are no parcel boundaries', async () => {
      const dto: ZoneDetailsResponseDto = {
        lat: 1,
        lng: 2,
        zone_details: rawApiPayload.zone_details as ZoneDetailsResponseDto['zone_details'],
        permitted_land_uses: { as_of_right: [], conditional_uses: [] },
        controls: {} as ZoneDetailsResponseDto['controls'],
        parcels: [],
      };
      zoneomicsRepo.findOne.mockResolvedValue({ data: dto });

      await expect(service.getPolygonVisualization('nowhere')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
