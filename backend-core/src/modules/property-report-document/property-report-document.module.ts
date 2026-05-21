import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyReportDocumentModel } from './entities/property-report-document.entity';
import { ClientReportDocumentModel } from '../client/entities/client-report-document.entity';
import { PropertyReportDocumentService } from './property-report-document.service';
import { MediaModule } from '../media/media.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PropertyReportDocumentModel,
      ClientReportDocumentModel,
    ]),
    MediaModule,
  ],
  providers: [PropertyReportDocumentService],
  exports: [PropertyReportDocumentService],
})
export class PropertyReportDocumentModule {}
