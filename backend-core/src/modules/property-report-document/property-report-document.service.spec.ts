import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In, Not } from 'typeorm';
import { PropertyReportDocumentService } from './property-report-document.service';
import { PropertyReportDocumentModel } from './entities/property-report-document.entity';
import { ClientReportDocumentModel } from '../client/entities/client-report-document.entity';
import { MediaService } from '../media/media.service';

describe('PropertyReportDocumentService', () => {
  let service: PropertyReportDocumentService;
  let prdRepo: {
    findOne: jest.Mock;
    find: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    softDelete: jest.Mock;
  };
  let crdRepo: { count: jest.Mock };
  let mediaService: {
    createBackendPdfUpload: jest.Mock;
    markForDeletionById: jest.Mock;
  };

  beforeEach(async () => {
    prdRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((x: unknown) => x),
      save: jest.fn((x: unknown) => Promise.resolve(x)),
      softDelete: jest.fn(),
    };
    crdRepo = {
      count: jest.fn(),
    };
    mediaService = {
      createBackendPdfUpload: jest.fn(),
      markForDeletionById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyReportDocumentService,
        { provide: getRepositoryToken(PropertyReportDocumentModel), useValue: prdRepo },
        { provide: getRepositoryToken(ClientReportDocumentModel), useValue: crdRepo },
        { provide: MediaService, useValue: mediaService },
      ],
    }).compile();

    service = module.get(PropertyReportDocumentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createForVersion', () => {
    it('creates media and persists row with snapshots', async () => {
      mediaService.createBackendPdfUpload.mockResolvedValue({ id: 99 } as never);
      prdRepo.save.mockResolvedValue({ id: 1 } as never);

      await service.createForVersion({
        propertyReportId: 5,
        version: 3,
        pdfBuffer: Buffer.from('%PDF'),
        propertyAddressSnapshot: '123 Main St',
        reportTypeSnapshot: 'Insight',
        reportTitleSnapshot: 'Property Insight Report',
      });

      expect(mediaService.createBackendPdfUpload).toHaveBeenCalledWith(
        expect.any(Buffer),
        'report.pdf',
        '123 Main St',
        3,
      );
      expect(prdRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          propertyReportId: 5,
          mediaId: 99,
          version: 3,
          propertyAddressSnapshot: '123 Main St',
        }),
      );
    });
  });

  describe('softDeleteOrphansForPropertyReport', () => {
    it('soft-deletes only documents with zero client deliveries', async () => {
      prdRepo.find.mockResolvedValue([
        { id: 10, mediaId: 100 } as PropertyReportDocumentModel,
        { id: 11, mediaId: 101 } as PropertyReportDocumentModel,
      ]);
      crdRepo.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(2);

      await service.softDeleteOrphansForPropertyReport(7);

      expect(prdRepo.find).toHaveBeenCalledWith({
        where: { propertyReportId: 7 },
      });
      expect(prdRepo.softDelete).toHaveBeenCalledWith({ id: 10 });
      expect(prdRepo.softDelete).not.toHaveBeenCalledWith({ id: 11 });
      expect(mediaService.markForDeletionById).toHaveBeenCalledWith(100);
      expect(mediaService.markForDeletionById).not.toHaveBeenCalledWith(101);
    });

    it('does nothing destructive when all documents are referenced', async () => {
      prdRepo.find.mockResolvedValue([{ id: 1, mediaId: 50 } as PropertyReportDocumentModel]);
      crdRepo.count.mockResolvedValue(1);

      await service.softDeleteOrphansForPropertyReport(1);

      expect(prdRepo.find).toHaveBeenCalledWith({
        where: { propertyReportId: 1 },
      });
      expect(prdRepo.softDelete).not.toHaveBeenCalled();
      expect(mediaService.markForDeletionById).not.toHaveBeenCalled();
    });

    it('skips soft-delete when document id is excluded (e.g. PRD created before junction rows exist)', async () => {
      prdRepo.find.mockResolvedValue([]);
      crdRepo.count.mockResolvedValue(0);

      await service.softDeleteOrphansForPropertyReport(7, {
        excludePropertyReportDocumentIds: [10],
      });

      expect(prdRepo.find).toHaveBeenCalledWith({
        where: { propertyReportId: 7, id: Not(In([10])) },
      });
      expect(crdRepo.count).not.toHaveBeenCalled();
      expect(prdRepo.softDelete).not.toHaveBeenCalled();
      expect(mediaService.markForDeletionById).not.toHaveBeenCalled();
    });

    it('still deletes non-excluded orphans when exclude list is partial', async () => {
      prdRepo.find.mockResolvedValue([
        { id: 11, mediaId: 101 } as PropertyReportDocumentModel,
      ]);
      crdRepo.count.mockResolvedValue(0);

      await service.softDeleteOrphansForPropertyReport(7, {
        excludePropertyReportDocumentIds: [10],
      });

      expect(prdRepo.find).toHaveBeenCalledWith({
        where: { propertyReportId: 7, id: Not(In([10])) },
      });
      expect(crdRepo.count).toHaveBeenCalledTimes(1);
      expect(crdRepo.count).toHaveBeenCalledWith({
        where: { propertyReportDocumentId: 11 },
      });
      expect(prdRepo.softDelete).toHaveBeenCalledWith({ id: 11 });
      expect(mediaService.markForDeletionById).toHaveBeenCalledWith(101);
    });
  });

  describe('softDeleteOrphansByDocumentIds', () => {
    it('does nothing when given an empty array', async () => {
      await service.softDeleteOrphansByDocumentIds([]);

      expect(prdRepo.find).not.toHaveBeenCalled();
      expect(prdRepo.softDelete).not.toHaveBeenCalled();
      expect(mediaService.markForDeletionById).not.toHaveBeenCalled();
    });

    it('soft-deletes documents with zero client references', async () => {
      prdRepo.find.mockResolvedValue([
        { id: 10, mediaId: 100 } as PropertyReportDocumentModel,
        { id: 11, mediaId: 101 } as PropertyReportDocumentModel,
      ]);
      crdRepo.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(3);

      await service.softDeleteOrphansByDocumentIds([10, 11]);

      expect(prdRepo.find).toHaveBeenCalledWith({
        where: { id: In([10, 11]) },
      });
      expect(prdRepo.softDelete).toHaveBeenCalledWith({ id: 10 });
      expect(prdRepo.softDelete).not.toHaveBeenCalledWith({ id: 11 });
      expect(mediaService.markForDeletionById).toHaveBeenCalledWith(100);
      expect(mediaService.markForDeletionById).not.toHaveBeenCalledWith(101);
    });

    it('preserves documents that still have client references', async () => {
      prdRepo.find.mockResolvedValue([
        { id: 20, mediaId: 200 } as PropertyReportDocumentModel,
      ]);
      crdRepo.count.mockResolvedValue(2);

      await service.softDeleteOrphansByDocumentIds([20]);

      expect(prdRepo.softDelete).not.toHaveBeenCalled();
      expect(mediaService.markForDeletionById).not.toHaveBeenCalled();
    });
  });
});
