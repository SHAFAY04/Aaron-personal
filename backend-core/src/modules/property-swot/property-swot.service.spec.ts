/* eslint-disable @typescript-eslint/unbound-method -- Jest mocks: expect(jest.mocked(repo.method)) */
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { PropertySwotService } from './property-swot.service';
import { PropertySwotModel } from './entities/property-swot.entity';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';

const mockRepository = () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
  create: jest.fn(),
  softDelete: jest.fn(),
});

const mockOpenaiService = () => ({
  getPropertySwotAnalysis: jest.fn(),
});

describe('PropertySwotService', () => {
  let service: PropertySwotService;
  let swotRepo: jest.Mocked<Repository<PropertySwotModel>>;
  let propertyRepo: jest.Mocked<Repository<PropertyModel>>;
  let propertyViewRepo: jest.Mocked<Repository<PropertyViewModel>>;
  let openaiService: jest.Mocked<OpenaiManagerService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertySwotService,
        {
          provide: getRepositoryToken(PropertySwotModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(PropertyModel),
          useFactory: mockRepository,
        },
        {
          provide: getRepositoryToken(PropertyViewModel),
          useFactory: mockRepository,
        },
        {
          provide: OpenaiManagerService,
          useFactory: mockOpenaiService,
        },
      ],
    }).compile();

    service = module.get(PropertySwotService);
    swotRepo = module.get(getRepositoryToken(PropertySwotModel));
    propertyRepo = module.get(getRepositoryToken(PropertyModel));
    propertyViewRepo = module.get(getRepositoryToken(PropertyViewModel));
    openaiService = module.get(OpenaiManagerService);
  });

  // ─── generate() ────────────────────────────────────────

  describe('generate', () => {
    const swotResult = {
      strengths: ['Good location'],
      weaknesses: ['Old roof'],
      opportunities: ['Renovation potential'],
      threats: ['Flood zone'],
    };

    it('should throw NotFoundException when property does not exist', async () => {
      propertyRepo.findOne.mockResolvedValue(null);

      await expect(
        service.generate({ propertyId: 999 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should create a new record on first call', async () => {
      propertyRepo.findOne.mockResolvedValue({ id: 1 } as any);
      propertyViewRepo.findOne.mockResolvedValue({
        data: { basicInfo: { propertyType: 'SFR' } },
      } as any);
      openaiService.getPropertySwotAnalysis.mockResolvedValue(swotResult);
      swotRepo.findOne.mockResolvedValue(null);
      swotRepo.create.mockImplementation((data: any) => data);
      swotRepo.save.mockImplementation(async (data: any) => data);

      const result = await service.generate({ propertyId: 1 });

      expect(jest.mocked(swotRepo.create)).toHaveBeenCalledWith(
        expect.objectContaining({
          propertyId: 1,
          strengths: ['Good location'],
          weaknesses: ['Old roof'],
          opportunities: ['Renovation potential'],
          threats: ['Flood zone'],
          isCustom: false,
        }),
      );
      expect(jest.mocked(swotRepo.save)).toHaveBeenCalled();
      expect(result.isCustom).toBe(false);
    });

    it('should update existing record on subsequent calls', async () => {
      const existing = {
        id: 5,
        propertyId: 1,
        strengths: ['Old strength'],
        weaknesses: [],
        opportunities: [],
        threats: [],
        instructions: null,
        isCustom: true,
      } as any;

      propertyRepo.findOne.mockResolvedValue({ id: 1 } as any);
      propertyViewRepo.findOne.mockResolvedValue({
        data: { basicInfo: { propertyType: 'SFR' } },
      } as any);
      openaiService.getPropertySwotAnalysis.mockResolvedValue(swotResult);
      swotRepo.findOne.mockResolvedValue(existing);
      swotRepo.save.mockImplementation(async (data: any) => data);

      const result = await service.generate({ propertyId: 1 });

      expect(jest.mocked(swotRepo.create)).not.toHaveBeenCalled();
      expect(result.strengths).toEqual(['Good location']);
      expect(result.isCustom).toBe(false);
    });

    it('should always set isCustom to false even when updating a custom record', async () => {
      const existing = {
        id: 5,
        propertyId: 1,
        strengths: ['Custom strength'],
        weaknesses: [],
        opportunities: [],
        threats: [],
        instructions: null,
        isCustom: true,
      } as any;

      propertyRepo.findOne.mockResolvedValue({ id: 1 } as any);
      propertyViewRepo.findOne.mockResolvedValue({
        data: { basicInfo: { propertyType: 'SFR' } },
      } as any);
      openaiService.getPropertySwotAnalysis.mockResolvedValue(swotResult);
      swotRepo.findOne.mockResolvedValue(existing);
      swotRepo.save.mockImplementation(async (data: any) => data);

      const result = await service.generate({ propertyId: 1 });
      expect(result.isCustom).toBe(false);
    });

    it('should pass instructions and existingSwotData to OpenAI', async () => {
      const existingSwotData = {
        strengths: ['Good view'],
        weaknesses: ['Small lot'],
        opportunities: ['Upzoning'],
        threats: ['Market downturn'],
      };

      propertyRepo.findOne.mockResolvedValue({ id: 1 } as any);
      propertyViewRepo.findOne.mockResolvedValue({
        data: { basicInfo: { propertyType: 'SFR' } },
      } as any);
      openaiService.getPropertySwotAnalysis.mockResolvedValue(swotResult);
      swotRepo.findOne.mockResolvedValue(null);
      swotRepo.create.mockImplementation((data: any) => data);
      swotRepo.save.mockImplementation(async (data: any) => data);

      await service.generate({
        propertyId: 1,
        instructions: 'Focus on location',
        existingSwotData,
      });

      expect(
        jest.mocked(openaiService.getPropertySwotAnalysis),
      ).toHaveBeenCalledWith(
        expect.any(String),
        'Focus on location',
        existingSwotData,
      );
    });

    it('should use PropertyView data as prompt context when available', async () => {
      const viewData = { basicInfo: { yearBuilt: '1998' } };
      propertyRepo.findOne.mockResolvedValue({ id: 1 } as any);
      propertyViewRepo.findOne.mockResolvedValue({ data: viewData } as any);
      openaiService.getPropertySwotAnalysis.mockResolvedValue(swotResult);
      swotRepo.findOne.mockResolvedValue(null);
      swotRepo.create.mockImplementation((data: any) => data);
      swotRepo.save.mockImplementation(async (data: any) => data);

      await service.generate({ propertyId: 1 });

      expect(
        jest.mocked(openaiService.getPropertySwotAnalysis),
      ).toHaveBeenCalledWith(
        JSON.stringify({ ...viewData, swotData: '{}' }),
        undefined,
        undefined,
      );
    });

    it('should throw NotFoundException when no PropertyView exists', async () => {
      propertyRepo.findOne.mockResolvedValue({ id: 1 } as any);
      propertyViewRepo.findOne.mockResolvedValue(null);

      await expect(service.generate({ propertyId: 1 })).rejects.toThrow(
        NotFoundException,
      );
      expect(
        jest.mocked(openaiService.getPropertySwotAnalysis),
      ).not.toHaveBeenCalled();
    });
  });

  // ─── patch() ───────────────────────────────────────────

  describe('patch', () => {
    it('should throw NotFoundException when record does not exist', async () => {
      swotRepo.findOne.mockResolvedValue(null);

      await expect(
        service.patch({ propertyId: 999, isActive: true }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should update only provided fields', async () => {
      const existing = {
        id: 5,
        propertyId: 1,
        strengths: ['Good location'],
        weaknesses: ['Old roof'],
        opportunities: ['Renovation'],
        threats: ['Flood zone'],
        isCustom: false,
      } as any;

      swotRepo.findOne.mockResolvedValue(existing);
      swotRepo.save.mockImplementation(async (data: any) => data);

      const result = await service.patch({
        propertyId: 1,
        isActive: true,
        strengths: ['Good location', 'Large lot'],
      });

      expect(result.strengths).toEqual(['Good location', 'Large lot']);
      expect(result.weaknesses).toEqual(['Old roof']);
      expect(result.opportunities).toEqual(['Renovation']);
      expect(result.threats).toEqual(['Flood zone']);
    });

    it('should always set isCustom to true', async () => {
      const existing = {
        id: 5,
        propertyId: 1,
        strengths: ['Good location'],
        weaknesses: ['Old roof'],
        opportunities: [],
        threats: [],
        isCustom: false,
      } as any;

      swotRepo.findOne.mockResolvedValue(existing);
      swotRepo.save.mockImplementation(async (data: any) => data);

      const result = await service.patch({
        propertyId: 1,
        isActive: true,
        weaknesses: ['Small lot'],
      });
      expect(result.isCustom).toBe(true);
    });

    it('should allow removing items by sending a shorter array', async () => {
      const existing = {
        id: 5,
        strengths: ['Good location', 'Large lot', 'New roof'],
        weaknesses: [],
        opportunities: [],
        threats: [],
        isCustom: false,
      } as any;

      swotRepo.findOne.mockResolvedValue(existing);
      swotRepo.save.mockImplementation(async (data: any) => data);

      const result = await service.patch({
        propertyId: 1,
        isActive: true,
        strengths: ['Good location'],
      });

      expect(result.strengths).toEqual(['Good location']);
    });

    it('should allow updating text of items', async () => {
      const existing = {
        id: 5,
        propertyId: 1,
        strengths: ['Good air'],
        weaknesses: [],
        opportunities: [],
        threats: [],
        isCustom: false,
      } as any;

      swotRepo.findOne.mockResolvedValue(existing);
      swotRepo.save.mockImplementation(async (data: any) => data);

      const result = await service.patch({
        propertyId: 1,
        isActive: true,
        strengths: ['Good frickin air'],
      });

      expect(result.strengths).toEqual(['Good frickin air']);
      expect(result.isCustom).toBe(true);
    });

    it('should update all four categories at once', async () => {
      const existing = {
        id: 5,
        strengths: ['a'],
        weaknesses: ['b'],
        opportunities: ['c'],
        threats: ['d'],
        isCustom: false,
      } as any;

      swotRepo.findOne.mockResolvedValue(existing);
      swotRepo.save.mockImplementation(async (data: any) => data);

      const result = await service.patch({
        propertyId: 1,
        isActive: true,
        strengths: ['x'],
        weaknesses: ['y'],
        opportunities: ['z'],
        threats: ['w'],
      });

      expect(result.strengths).toEqual(['x']);
      expect(result.weaknesses).toEqual(['y']);
      expect(result.opportunities).toEqual(['z']);
      expect(result.threats).toEqual(['w']);
      expect(result.isCustom).toBe(true);
    });
  });
});
