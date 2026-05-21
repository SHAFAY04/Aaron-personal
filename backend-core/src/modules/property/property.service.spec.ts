/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { PropertyService } from './property.service';
import { PropertyModel } from './entities/property.entity';
import { DemographicModel } from './entities/demographic.entity';
import { LastSaleModel } from './entities/last-sale.entity';
import { LinkedPropertyInfoModel } from './entities/linked-property-info.entity';
import { LotInfoModel } from './entities/lot-info.entity';
import { OwnerInfoModel } from './entities/owner-info.entity';
import { PropertyInfoModel } from './entities/property-info.entity';
import { TaxInfoModel } from './entities/tax-info.entity';
import { SaleHistoryModel } from './entities/sale-history.entity';
import { ParcelBoundaryModel } from './entities/parcel-boundary.entity';
import { ExternalInfoModel } from './entities/property-external-info.entity';
import { PropertyViewModel } from './entities/property-view.entity';
import { PropertyDocumentModel } from '../property-document/entities/propertyDocuments.entity';
import { MediaService } from '../media/media.service';
import { RealestateapiService } from '../realestateapi/realestateapi.service';
import { PreciselyService } from '../precisely/precisely.service';
import { ZoneomicsService } from '../zoneomics/zoneomics.service';
import { PropertySwotService } from '../property-swot/property-swot.service';
import { CustomFieldService } from '../custom-field/custom-field.service';
import { MessageResponseDto } from 'src/dtos/message-response.dto';
import { PropertyHelperService } from '../property-helper/property-helper.service';
import { PropertyComparableService } from '../property-comparable/property-comparable.service';
import { PropertyReportService } from '../property-report/property-report.service';
import { WebsearchService } from '../websearch/websearch.service';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';
import { BullmqService } from '../bullmq/bullmq.service';

const mockRepository = () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
  softDelete: jest.fn(),
  createQueryBuilder: jest.fn(),
  update: jest.fn(),
  query: jest.fn(),
});

describe('PropertyService', () => {
  let service: PropertyService;
  let propertyRepo: jest.Mocked<Repository<PropertyModel>>;
  let externalInfoRepo: jest.Mocked<Repository<ExternalInfoModel>>;
  let propertyViewRepo: jest.Mocked<Repository<PropertyViewModel>>;
  let propertyDocumentRepo: jest.Mocked<Repository<PropertyDocumentModel>>;
  let mediaService: jest.Mocked<MediaService>;
  let propertyReportService: jest.Mocked<
    Pick<PropertyReportService, 'softDeleteByPropertyId'>
  >;
  let propertyComparableService: jest.Mocked<
    Pick<PropertyComparableService, 'softDeleteByPropertyId'>
  >;
  let propertySwotService: jest.Mocked<
    Pick<PropertySwotService, 'patch' | 'softDeleteByPropertyId'>
  >;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyService,
        {
          provide: getRepositoryToken(PropertyModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(DemographicModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(LastSaleModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(LinkedPropertyInfoModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(LotInfoModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(OwnerInfoModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(PropertyInfoModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(TaxInfoModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(SaleHistoryModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(ParcelBoundaryModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(ExternalInfoModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(PropertyViewModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(PropertyDocumentModel),
          useFactory: mockRepository,
        },
        { provide: RealestateapiService, useValue: {} },
        { provide: PreciselyService, useValue: {} },
        { provide: ZoneomicsService, useValue: {} },
        { provide: MediaService, useValue: { markForDeletionById: jest.fn() } },
        {
          provide: PropertySwotService,
          useValue: {
            patch: jest.fn(),
            softDeleteByPropertyId: jest.fn(),
          },
        },
        {
          provide: CustomFieldService,
          useValue: { validateFieldIds: jest.fn() },
        },
        {
          provide: PropertyHelperService,
          useValue: { fetchPropertyDataV2: jest.fn(), saveProperty: jest.fn() },
        },
        {
          provide: PropertyComparableService,
          useValue: {
            getComparableListing: jest.fn(),
            updateComparableListingStatus: jest.fn(),
            softDeleteByPropertyId: jest.fn(),
          },
        },
        {
          provide: PropertyReportService,
          useValue: { softDeleteByPropertyId: jest.fn() },
        },
        { provide: WebsearchService, useValue: { searchPropertyDetailsOnline: jest.fn() } },
        { provide: OpenaiManagerService, useValue: { getCoreValuesCleaned: jest.fn() } },
        {
          provide: BullmqService,
          useValue: { enqueueBackendAiScraperCall: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<PropertyService>(PropertyService);
    propertyRepo = module.get(getRepositoryToken(PropertyModel));
    externalInfoRepo = module.get(getRepositoryToken(ExternalInfoModel));
    propertyViewRepo = module.get(getRepositoryToken(PropertyViewModel));
    propertyDocumentRepo = module.get(
      getRepositoryToken(PropertyDocumentModel),
    );
    mediaService = module.get(MediaService);
    propertyReportService = module.get(PropertyReportService);
    propertyComparableService = module.get(PropertyComparableService);
    propertySwotService = module.get(PropertySwotService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('propertyViewListing', () => {
    it('filters by pv.hasConflicts when payload.hasConflicts is provided', async () => {
      const qb: Record<string, jest.Mock> = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      propertyViewRepo.createQueryBuilder.mockReturnValue(qb as any);

      await service.propertyViewListing({
        page: 1,
        size: 10,
        search: '',
        hasConflicts: true,
      } as any);

      expect(qb.andWhere).toHaveBeenCalledWith(
        'pv.hasConflicts = :hasConflicts',
        {
          hasConflicts: true,
        },
      );
    });

    it('filters county via ILIKE on trimmed payload.location', async () => {
      const qb: Record<string, jest.Mock> = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      propertyViewRepo.createQueryBuilder.mockReturnValue(qb as any);

      await service.propertyViewListing({
        page: 1,
        size: 10,
        search: '',
        location: '  Washington  ',
      } as any);

      expect(qb.andWhere).toHaveBeenCalledWith(
        `pv.data->'core'->'location'->>'county' ILIKE :county`,
        { county: '%Washington%' },
      );
    });
  });

  describe('locationCounts', () => {
    it('paginates and filters by county search', async () => {
      // 1st call: total subquery
      propertyRepo.query
        .mockResolvedValueOnce([{ total: 2 }])
        // 2nd call: page rows
        .mockResolvedValueOnce([
          { location: 'Washington County', count: '2' },
          { location: 'Benton County', count: '1' },
        ]);

      const res = await service.locationCounts({
        page: 2,
        size: 10,
        search: 'County',
      } as any);

      expect(propertyRepo.query).toHaveBeenCalledTimes(2);

      const [totalSql, totalParams] = propertyRepo.query.mock.calls[0];
      expect(String(totalSql)).toContain('COUNT');
      expect(String(totalSql)).toContain('a.county ILIKE');
      expect(totalParams).toEqual(['%County%']);

      const [pageSql, pageParams] = propertyRepo.query.mock.calls[1];
      expect(String(pageSql)).toContain('GROUP BY a.county');
      expect(String(pageSql)).toContain('ORDER BY a.county');
      expect(String(pageSql)).toContain('LIMIT');
      expect(String(pageSql)).toContain('OFFSET');
      expect(pageParams).toEqual(['%County%', 10, 10]);

      expect(res).toEqual(
        expect.objectContaining({
          data: [
            expect.objectContaining({
              location: 'Washington County',
              count: 2,
            }),
            expect.objectContaining({ location: 'Benton County', count: 1 }),
          ],
          total: 2,
          currentPage: 2,
          pageSize: 10,
          hasPrevPage: true,
          hasNextPage: false,
        }),
      );
    });
  });

  describe('getPropertyViewListingPropertyTypes', () => {
    it('adds LIMIT/OFFSET and optional ILIKE search', async () => {
      propertyViewRepo.query
        .mockResolvedValueOnce([{ total: 2 }])
        .mockResolvedValueOnce([
          { type: 'Office Building' },
          { type: 'Residential' },
        ] as any);

      const res = await service.getPropertyViewListingPropertyTypes({
        page: 2,
        size: 5,
        search: 'office',
      } as any);

      expect(propertyViewRepo.query).toHaveBeenCalledTimes(2);
      const [totalSql, totalParams] = propertyViewRepo.query.mock.calls[0];
      expect(String(totalSql)).toContain('COUNT');
      expect(String(totalSql)).toContain('pv.property_type ILIKE');
      expect(totalParams).toEqual(['%office%']);

      const [pageSql, pageParams] = propertyViewRepo.query.mock.calls[1];
      expect(String(pageSql)).toContain('pv.property_type ILIKE');
      expect(String(pageSql)).toContain('LIMIT');
      expect(String(pageSql)).toContain('OFFSET');
      expect(pageParams).toEqual(['%office%', 5, 5]);

      expect(res).toEqual(
        expect.objectContaining({
          data: ['Office Building', 'Residential'],
          total: 2,
          currentPage: 2,
          pageSize: 5,
        }),
      );
    });
  });

  describe('deletePropertyData', () => {
    const propertyId = 1;

    it('should throw NotFoundException if property does not exist', async () => {
      propertyRepo.findOne.mockResolvedValue(null);

      await expect(service.deletePropertyDataById(propertyId)).rejects.toThrow(
        NotFoundException,
      );

      expect(propertyRepo.findOne).toHaveBeenCalledWith({
        where: { id: propertyId, deletedAt: IsNull() },
      });
    });

    it('should delete all non-core data for the property', async () => {
      const mockProperty = { id: propertyId } as PropertyModel;
      const mockDocuments = [
        { id: 10, propertyId, mediaId: 100 },
        { id: 11, propertyId, mediaId: 101 },
      ] as PropertyDocumentModel[];

      propertyRepo.findOne.mockResolvedValue(mockProperty);
      propertyDocumentRepo.find.mockResolvedValue(mockDocuments);
      propertyDocumentRepo.softDelete.mockResolvedValue({ affected: 2 } as any);
      mediaService.markForDeletionById.mockResolvedValue(undefined);
      propertyReportService.softDeleteByPropertyId.mockResolvedValue(undefined);
      externalInfoRepo.softDelete.mockResolvedValue({ affected: 1 } as any);
      propertyViewRepo.softDelete.mockResolvedValue({ affected: 1 } as any);
      propertyComparableService.softDeleteByPropertyId.mockResolvedValue(
        undefined,
      );
      propertySwotService.softDeleteByPropertyId.mockResolvedValue(undefined);

      const result = await service.deletePropertyDataById(propertyId);

      expect(result).toEqual(
        new MessageResponseDto(
          `Non-core data deleted for property ${propertyId}`,
        ),
      );

      expect(mediaService.markForDeletionById).toHaveBeenCalledTimes(2);
      expect(mediaService.markForDeletionById).toHaveBeenCalledWith(100);
      expect(mediaService.markForDeletionById).toHaveBeenCalledWith(101);

      expect(propertyDocumentRepo.softDelete).toHaveBeenCalledWith({
        propertyId,
      });

      expect(propertyReportService.softDeleteByPropertyId).toHaveBeenCalledWith(
        propertyId,
      );

      expect(externalInfoRepo.softDelete).toHaveBeenCalledWith({ propertyId });

      expect(propertyViewRepo.softDelete).toHaveBeenCalledWith({ propertyId });

      expect(
        propertyComparableService.softDeleteByPropertyId,
      ).toHaveBeenCalledWith(propertyId);

      expect(propertySwotService.softDeleteByPropertyId).toHaveBeenCalledWith(
        propertyId,
      );
    });

    it('should handle property with no documents gracefully', async () => {
      const mockProperty = { id: propertyId } as PropertyModel;

      propertyRepo.findOne.mockResolvedValue(mockProperty);
      propertyDocumentRepo.find.mockResolvedValue([]);
      propertyReportService.softDeleteByPropertyId.mockResolvedValue(undefined);
      externalInfoRepo.softDelete.mockResolvedValue({ affected: 0 } as any);
      propertyViewRepo.softDelete.mockResolvedValue({ affected: 0 } as any);
      propertyComparableService.softDeleteByPropertyId.mockResolvedValue(
        undefined,
      );
      propertySwotService.softDeleteByPropertyId.mockResolvedValue(undefined);

      const result = await service.deletePropertyDataById(propertyId);

      expect(result).toEqual(
        new MessageResponseDto(
          `Non-core data deleted for property ${propertyId}`,
        ),
      );

      expect(mediaService.markForDeletionById).not.toHaveBeenCalled();
      expect(propertyDocumentRepo.softDelete).not.toHaveBeenCalled();
    });
  });
});
