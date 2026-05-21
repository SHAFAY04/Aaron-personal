import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientService } from './client.service';
import { ClientController } from './client.controller';
import { ClientModel } from './entities/client.entity';
import { ClientReportDocumentModel } from './entities/client-report-document.entity';
import { PropertyReportModel } from '../property-report/entities/property-report.entity';
import { PropertyReportDocumentModel } from '../property-report-document/entities/property-report-document.entity';
import { PropertyReportDocumentModule } from '../property-report-document/property-report-document.module';
import { MailModule } from '../mail/mail.module';
import { PuppeteerPdfModule } from '../puppeteer-pdf/puppeteer-pdf.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ClientModel,
      ClientReportDocumentModel,
      PropertyReportModel,
      PropertyReportDocumentModel,
    ]),
    PropertyReportDocumentModule,
    MailModule,
    PuppeteerPdfModule,
  ],
  providers: [ClientService],
  controllers: [ClientController],
})
export class ClientModule {}
