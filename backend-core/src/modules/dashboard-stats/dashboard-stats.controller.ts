import { Controller, Get } from '@nestjs/common';
import { Authorized } from 'src/decorators/authorize.decorator';
import { DashboardStatsService } from './dashboard-stats.service';
import { DashboardStatsResponse } from './dtos/dashboard-stats.response';

@Authorized()
@Controller('dashboard-stats')
export class DashboardStatsController {

    constructor(
        private readonly _dashboardStatsService:DashboardStatsService
    ) { }
    
    @Get('/')
    async getDashboardStats():Promise<DashboardStatsResponse> {
        return await this._dashboardStatsService.getDashboardStats()
    }

    @Get('/recent-property')
    async getRecentPropertyAnalyzedDetails() {
        return await this._dashboardStatsService.getRecentPropertyAnalyzedDetails()
    }
}
