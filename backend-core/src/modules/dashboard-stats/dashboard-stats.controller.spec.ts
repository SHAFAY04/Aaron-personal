import { Test, TestingModule } from '@nestjs/testing';
import { DashboardStatsController } from './dashboard-stats.controller';
import { DashboardStatsService } from './dashboard-stats.service';

describe('DashboardStatsController', () => {
  let controller: DashboardStatsController;
  let service: jest.Mocked<DashboardStatsService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardStatsController],
      providers: [
        {
          provide: DashboardStatsService,
          useValue: {
            getDashboardStats: jest.fn(),
            getRecentPropertyAnalyzedDetails: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<DashboardStatsController>(DashboardStatsController);
    service = module.get(DashboardStatsService) as jest.Mocked<DashboardStatsService>;
  });

  it('getDashboardStats should delegate to service', async () => {
    const expected = { clientCount: 1, propertyCount: 2, reportsCount: 3 };
    service.getDashboardStats.mockResolvedValue(expected);

    await expect(controller.getDashboardStats()).resolves.toEqual(expected);
    expect(service.getDashboardStats).toHaveBeenCalledTimes(1);
    expect(service.getRecentPropertyAnalyzedDetails).not.toHaveBeenCalled();
  });

  it('getRecentPropertyAnalyzedDetails should delegate to service', async () => {
    const expected = { any: 'value' };
    service.getRecentPropertyAnalyzedDetails.mockResolvedValue(expected);

    await expect(controller.getRecentPropertyAnalyzedDetails()).resolves.toEqual(expected);
    expect(service.getRecentPropertyAnalyzedDetails).toHaveBeenCalledTimes(1);
    expect(service.getDashboardStats).not.toHaveBeenCalled();
  });
});
