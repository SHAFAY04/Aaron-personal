import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PropertyReportService } from './property-report.service';
import {
  PropertyReportModel,
  ReportStatusEnum,
} from './entities/property-report.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { PropertyComparableModel } from '../property-comparable/entities/property-comparable.entity';
import { PropertySwotModel } from '../property-swot/entities/property-swot.entity';
import { PropertyHelperService } from '../property-helper/property-helper.service';
import { PropertyComparableService } from '../property-comparable/property-comparable.service';
import { PuppeteerPdfService } from '../puppeteer-pdf/puppeteer-pdf.service';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';
describe('PropertyReportService (version semantics)', () => {
  let service: PropertyReportService;
  let prRepo: { findOne: jest.Mock; save: jest.Mock };

  beforeEach(async () => {
    prRepo = {
      findOne: jest.fn(),
      save: jest.fn((x: PropertyReportModel) => Promise.resolve(x)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyReportService,
        { provide: getRepositoryToken(PropertyReportModel), useValue: prRepo },
        { provide: getRepositoryToken(PropertyViewModel), useValue: {} },
        { provide: getRepositoryToken(PropertyComparableModel), useValue: {} },
        { provide: getRepositoryToken(PropertySwotModel), useValue: {} },
        { provide: PropertyHelperService, useValue: {} },
        { provide: PropertyComparableService, useValue: {} },
        { provide: PuppeteerPdfService, useValue: {} },
        { provide: OpenaiManagerService, useValue: {} },
      ],
    }).compile();

    service = module.get(PropertyReportService);
  });

  describe('savePropertyReport', () => {
    it('sets version to 1 for a new report row', async () => {
      prRepo.findOne.mockResolvedValue(null);

      await service.savePropertyReport('<p>a</p>', 10, 99);

      expect(prRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          propertyId: 10,
          htmlContent: '<p>a</p>',
          version: 1,
        }),
      );
    });

    it('does not reset version when updating existing report HTML', async () => {
      prRepo.findOne.mockResolvedValue({
        id: 5,
        propertyId: 10,
        version: 2,
        htmlContent: '<p>old</p>',
      } as PropertyReportModel);

      await service.savePropertyReport('<p>regen</p>', 10, 5);

      expect(prRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 5,
          version: 2,
          htmlContent: '<p>regen</p>',
        }),
      );
    });
  });

  describe('saveReport', () => {
    it('increments version only when html content changes', async () => {
      prRepo.findOne.mockResolvedValue({
        propertyId: 7,
        htmlContent: '<p>same</p>',
        version: 1,
        reportStatus: ReportStatusEnum.completed,
      } as PropertyReportModel);

      await service.saveReport({
        propertyId: 7,
        htmlContent: '<p>same</p>',
        status: ReportStatusEnum.completed,
      });

      expect(prRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ version: 1 }),
      );

      prRepo.findOne.mockResolvedValue({
        propertyId: 7,
        htmlContent: '<p>same</p>',
        version: 1,
        reportStatus: ReportStatusEnum.completed,
      } as PropertyReportModel);

      await service.saveReport({
        propertyId: 7,
        htmlContent: '<p>edited</p>',
        status: ReportStatusEnum.completed,
      });

      expect(prRepo.save).toHaveBeenLastCalledWith(
        expect.objectContaining({ version: 2 }),
      );
    });
  });
});
