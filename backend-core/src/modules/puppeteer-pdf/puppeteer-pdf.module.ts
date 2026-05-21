import { Module } from '@nestjs/common';
import { PuppeteerPdfService } from './puppeteer-pdf.service';
import { PuppeteerPdfController } from './puppeteer-pdf.controller';

@Module({
  controllers: [PuppeteerPdfController],
  providers: [PuppeteerPdfService],
  exports: [PuppeteerPdfService],
})
export class PuppeteerPdfModule {}
