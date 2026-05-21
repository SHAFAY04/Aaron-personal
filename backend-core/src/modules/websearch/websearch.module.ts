import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebsearchController } from './websearch.controller';
import { WebsearchService } from './websearch.service';
import { OpenaiManagerModule } from '../openai-manager/openai-manager.module';
import { PropertyMarketContextDocumentModule } from '../market-context-document/property-market-context-document.module';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { ExternalInfoModel } from '../property/entities/property-external-info.entity';

@Module({
  imports: [
    OpenaiManagerModule,
    PropertyMarketContextDocumentModule,
    TypeOrmModule.forFeature([
      PropertyModel,
      PropertyViewModel,
      ExternalInfoModel,
    ]),
  ],
  controllers: [WebsearchController],
  providers: [WebsearchService],
  exports: [WebsearchService],
})
export class WebsearchModule {}
