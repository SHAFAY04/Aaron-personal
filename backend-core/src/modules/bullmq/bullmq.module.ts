import { Module, forwardRef } from '@nestjs/common';
import { BullmqService } from './bullmq.service';
import { BullModule } from '@nestjs/bullmq';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { LoggerProcessor } from './processors/logger-processor';
import { MediaModule } from '../media/media.module';
import { DeleteMediaProcessor } from './processors/delete-media-processor';
import { MarketContextProcessor } from './processors/market-context-processor';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyMarketContextDocumentModel } from '../market-context-document/entities/property-market-context-document.entity';
import { ScraperProcessor } from './processors/scraper-processor';
import { ExternalInfoModel } from '../property/entities/property-external-info.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { WebsearchModule } from '../websearch/websearch.module';
import { WebSearchProcessor } from './processors/web-search-processor';
import { OpenaiManagerModule } from '../openai-manager/openai-manager.module';
import { MediaModel } from '../media/entities/media.entity';
import { OcrProcessor } from './processors/ocr-processor';
import { PropertyDocumentModel } from '../property-document/entities/propertyDocuments.entity';

@Module({
  imports: [
    MediaModule,
    OpenaiManagerModule,
    forwardRef(() => WebsearchModule),
    TypeOrmModule.forFeature([
      PropertyMarketContextDocumentModel,
      PropertyDocumentModel,
      PropertyViewModel,
      ExternalInfoModel,
      PropertyViewModel,
      MediaModel
    ]),
    BullModule.registerQueue({
      name: 'console-logger-queue',
    },
    {
      name: 'delete-media-queue'
      },
      {
        name: 'market-context-queue'
      },
      {
        name: 'scraper-queue'
      },
      {
        name: 'web-search-queue'
      },
      {
        name: 'ocr-queue'
      },
    ),
    BullBoardModule.forFeature({
      name: 'console-logger-queue',
      adapter: BullMQAdapter,
    },
    {
      name: 'delete-media-queue',
      adapter: BullMQAdapter,
    },
    {
      name: 'market-context-queue',
      adapter: BullMQAdapter,
    },
    {
      name: 'scraper-queue',
      adapter: BullMQAdapter,
    },
    {
      name: 'web-search-queue',
      adapter: BullMQAdapter,
    },
    {
      name: 'ocr-queue',
      adapter: BullMQAdapter,
    },
    )
  ],
  providers: [OcrProcessor,BullmqService, LoggerProcessor,DeleteMediaProcessor,MarketContextProcessor,ScraperProcessor, WebSearchProcessor],
  exports:[BullmqService]
})
export class BullmqModule {}
