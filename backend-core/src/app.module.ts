import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DATA_SOURCE_OPTIONS } from './database/data-source.config';
import { AuthModule } from './modules/auth/auth.module';
import { PropertyModule } from './modules/property/property.module';
import { RealestateapiModule } from './modules/realestateapi/realestateapi.module';
import { RegridModule } from './modules/regrid/regrid.module';
import { PuppeteerPdfModule } from './modules/puppeteer-pdf/puppeteer-pdf.module';
import { PreciselyModule } from './modules/precisely/precisely.module';
import { OpenaiManagerModule } from './modules/openai-manager/openai-manager.module';
import { CopilotModule } from './modules/copilot/copilot.module';
import { ZoneomicsModule } from './modules/zoneomics/zoneomics.module';
import { MailModule } from './modules/mail/mail.module';
import { MediaModule } from './modules/media/media.module';
import { PropertyDocumentModule } from './modules/property-document/property-document.module';
import { PropertySwotModule } from './modules/property-swot/property-swot.module';
import { CustomFieldModule } from './modules/custom-field/custom-field.module';
import { ClientModule } from './modules/client/client.module';
import { PropertyReportDocumentModule } from './modules/property-report-document/property-report-document.module';
import { PropertyMarketContextDocumentModule } from './modules/market-context-document/property-market-context-document.module';
import { WebsearchModule } from './modules/websearch/websearch.module';
import { BullmqModule } from './modules/bullmq/bullmq.module';
import { BullModule } from '@nestjs/bullmq';
import { BullBoardModule } from '@bull-board/nestjs';
import { AppEnv } from './helpers/env.helper';
import { ExpressAdapter } from '@bull-board/express';
import basicAuth from 'express-basic-auth';
import { DashboardStatsModule } from './modules/dashboard-stats/dashboard-stats.module';
import { PropertyMapModule } from './modules/property-map/property-map.module';


@Module({
  imports: [
    TypeOrmModule.forRoot(DATA_SOURCE_OPTIONS),
    ScheduleModule.forRoot(),
    AuthModule,
    PropertyModule,
    RealestateapiModule,
    RegridModule,
    PuppeteerPdfModule,
    PreciselyModule,
    OpenaiManagerModule,
    CopilotModule,
    ZoneomicsModule,
    MailModule,
    MediaModule,
    PropertyDocumentModule,
    PropertySwotModule,
    CustomFieldModule,
    ClientModule,
    PropertyReportDocumentModule,
    PropertyMarketContextDocumentModule,
    WebsearchModule,
    BullModule.forRoot({
      connection: {
        host: AppEnv('REDIS_HOST', 'localhost'),
        port: AppEnv('REDIS_PORT', 6379),
      },
    }),
    BullmqModule,
BullBoardModule.forRootAsync({
  useFactory: () => {
    const user = process.env.BULL_BOARD_USER || 'admin';
    const pass = process.env.BULL_BOARD_PASSWORD || 'admin';

    return {
      route: '/queues',
      adapter: ExpressAdapter,
      middleware: [
        basicAuth({
          users: {
            [user]: pass,
          },
          challenge: true,
        }),
      ],
    };
  },
}),
    DashboardStatsModule,
    PropertyMapModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
