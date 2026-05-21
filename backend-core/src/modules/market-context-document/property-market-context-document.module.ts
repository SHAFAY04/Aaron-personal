import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyMarketContextDocumentModel } from './entities/property-market-context-document.entity';
import { MediaModel } from '../media/entities/media.entity';
import { PropertyMarketContextDocumentController } from './property-market-context-document.controller';
import { PropertyMarketContextDocumentService } from './property-market-context-document.service';
import { MediaModule } from '../media/media.module';
import { BullmqModule } from '../bullmq/bullmq.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PropertyMarketContextDocumentModel,
      MediaModel,
    ]),
    MediaModule,
    forwardRef(() => BullmqModule)
  ],
  controllers: [PropertyMarketContextDocumentController],
  providers: [PropertyMarketContextDocumentService],
  exports: [PropertyMarketContextDocumentService],
})
export class PropertyMarketContextDocumentModule {}
