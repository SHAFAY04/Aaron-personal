import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyReportModel } from './entities/property-report.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { PropertyComparableModel } from '../property-comparable/entities/property-comparable.entity';
import { PropertySwotModel } from '../property-swot/entities/property-swot.entity';
import { PropertyReportService } from './property-report.service';
import { PropertyReportController } from './property-report.controller';
import { PropertyHelperModule } from '../property-helper/property-helper.module';
import { PropertyComparableModule } from '../property-comparable/property-comparable.module';
import { PuppeteerPdfModule } from '../puppeteer-pdf/puppeteer-pdf.module';
import { OpenaiManagerModule } from '../openai-manager/openai-manager.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      PropertyReportModel,
      PropertyViewModel,
      PropertyComparableModel,
      PropertySwotModel,
    ]),
    PropertyHelperModule,
    PropertyComparableModule,
    PuppeteerPdfModule,
    OpenaiManagerModule,
  ],
  controllers: [PropertyReportController],
  providers: [PropertyReportService],
  exports: [PropertyReportService],
})
export class PropertyReportModule {}
