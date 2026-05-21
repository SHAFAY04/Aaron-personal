import { Test, TestingModule } from '@nestjs/testing';
import { DashboardStatsService } from './dashboard-stats.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException } from '@nestjs/common';
import { ClientModel } from '../client/entities/client.entity';
import { PropertyReportModel } from '../property-report/entities/property-report.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { PropertyService } from '../property/property.service';

describe('DashboardStatsService', () => {
  let service: DashboardStatsService;
  let clientRepo: { count: jest.Mock };
  let propertyReportRepo: { count: jest.Mock };
  let propertyViewRepo: { count: jest.Mock; findOne: jest.Mock };
  let propertyService: { getPropertyViewDetails: jest.Mock };

  beforeEach(async () => {
    clientRepo = { count: jest.fn() };
    propertyReportRepo = { count: jest.fn() };
    propertyViewRepo = { count: jest.fn(), findOne: jest.fn() };
    propertyService = { getPropertyViewDetails: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardStatsService,
        { provide: getRepositoryToken(ClientModel), useValue: clientRepo },
        { provide: getRepositoryToken(PropertyReportModel), useValue: propertyReportRepo },
        { provide: getRepositoryToken(PropertyViewModel), useValue: propertyViewRepo },
        { provide: PropertyService, useValue: propertyService },
      ],
    }).compile();

    service = module.get<DashboardStatsService>(DashboardStatsService);
  });

  describe('getDashboardStats', () => {
    it('returns counts from all repositories', async () => {
      clientRepo.count.mockResolvedValue(10);
      propertyReportRepo.count.mockResolvedValue(20);
      propertyViewRepo.count.mockResolvedValue(30);

      await expect(service.getDashboardStats()).resolves.toEqual({
        clientCount: 10,
        propertyCount: 30,
        reportsCount: 20,
      });
      expect(clientRepo.count).toHaveBeenCalledTimes(1);
      expect(propertyReportRepo.count).toHaveBeenCalledTimes(1);
      expect(propertyViewRepo.count).toHaveBeenCalledTimes(1);
    });

    it('throws ConflictException when client count fails', async () => {
      clientRepo.count.mockRejectedValue(new Error('db down'));

      await expect(service.getDashboardStats()).rejects.toBeInstanceOf(ConflictException);
      await expect(service.getDashboardStats()).rejects.toMatchObject({
        message: 'Error getting clients count',
      });
      expect(propertyReportRepo.count).not.toHaveBeenCalled();
      expect(propertyViewRepo.count).not.toHaveBeenCalled();
    });

    it('throws ConflictException when report count fails', async () => {
      clientRepo.count.mockResolvedValue(1);
      propertyReportRepo.count.mockRejectedValue(new Error('db down'));

      await expect(service.getDashboardStats()).rejects.toBeInstanceOf(ConflictException);
      await expect(service.getDashboardStats()).rejects.toMatchObject({
        message: 'Error getting total reports generated count',
      });
      expect(propertyViewRepo.count).not.toHaveBeenCalled();
    });

    it('throws ConflictException when property count fails', async () => {
      clientRepo.count.mockResolvedValue(1);
      propertyReportRepo.count.mockResolvedValue(2);
      propertyViewRepo.count.mockRejectedValue(new Error('db down'));

      await expect(service.getDashboardStats()).rejects.toBeInstanceOf(ConflictException);
      await expect(service.getDashboardStats()).rejects.toMatchObject({
        message: 'Error getting total properties analyzed count',
      });
    });
  });

  describe('getRecentPropertyAnalyzedDetails', () => {
    it('returns {} when no recent property exists', async () => {
      propertyViewRepo.findOne.mockResolvedValue(null);

      await expect(service.getRecentPropertyAnalyzedDetails()).resolves.toEqual({});
      expect(propertyViewRepo.findOne).toHaveBeenCalledTimes(1);
      expect(propertyService.getPropertyViewDetails).not.toHaveBeenCalled();
    });

    it('returns property view details for most recent property', async () => {
      propertyViewRepo.findOne.mockResolvedValue({ propertyId: 'prop-1' });
      propertyService.getPropertyViewDetails.mockResolvedValue({ id: 'prop-1', ok: true });

      await expect(service.getRecentPropertyAnalyzedDetails()).resolves.toEqual({ id: 'prop-1', ok: true });
      expect(propertyViewRepo.findOne).toHaveBeenCalledWith({
        where: {},
        order: { createdAt: 'DESC' },
      });
      expect(propertyService.getPropertyViewDetails).toHaveBeenCalledTimes(1);
      expect(propertyService.getPropertyViewDetails).toHaveBeenCalledWith({ propertyId: 'prop-1' });
    });

    it('throws ConflictException when findOne fails', async () => {
      propertyViewRepo.findOne.mockRejectedValue(new Error('db down'));

      await expect(service.getRecentPropertyAnalyzedDetails()).rejects.toBeInstanceOf(ConflictException);
      await expect(service.getRecentPropertyAnalyzedDetails()).rejects.toMatchObject({
        message: 'Error getting recent property analyzed',
      });
    });
  });
});
