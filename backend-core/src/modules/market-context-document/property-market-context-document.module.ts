import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyMarketContextDocumentModel } from './entities/property-market-context-document.entity';
import { MediaModel } from '../media/entities/media.entity';
import { PropertyMarketContextDocumentController } from './property-market-context-document.controller';
import { PropertyMarketContextDocumentService } from './property-market-context-document.service';
import { MediaModule } from '../media/media.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PropertyMarketContextDocumentModel,
      MediaModel,
    ]),
    MediaModule,
  ],
  controllers: [PropertyMarketContextDocumentController],
  providers: [PropertyMarketContextDocumentService],
  exports: [PropertyMarketContextDocumentService],
})
export class PropertyMarketContextDocumentModule {}
