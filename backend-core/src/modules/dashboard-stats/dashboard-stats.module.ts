import { Module } from '@nestjs/common';
import { DashboardStatsController } from './dashboard-stats.controller';
import { DashboardStatsService } from './dashboard-stats.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientModel } from '../client/entities/client.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { PropertyReportModel } from '../property-report/entities/property-report.entity';
import { PropertyModule } from '../property/property.module';

@Module({
  imports:[TypeOrmModule.forFeature([ClientModel,PropertyViewModel,PropertyReportModel]),PropertyModule],
  controllers: [DashboardStatsController],
  providers: [DashboardStatsService]
})
export class DashboardStatsModule {}
