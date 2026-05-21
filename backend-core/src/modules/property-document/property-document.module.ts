import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { PropertyDocumentModel } from './entities/propertyDocuments.entity';
import { MediaModel } from '../media/entities/media.entity';
import { PropertyDocumentController } from './property-document.controller';
import { PropertyDocumentService } from './property-document.service';
import { MediaModule } from '../media/media.module';
import { OpenaiManagerModule } from '../openai-manager/openai-manager.module';
import { BullmqModule } from '../bullmq/bullmq.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      PropertyDocumentModel,
      PropertyModel,
      PropertyViewModel,
      MediaModel,
    ]),
    BullmqModule,
    MediaModule,
    OpenaiManagerModule
  ],
  controllers: [PropertyDocumentController],
  providers: [PropertyDocumentService],
})
export class PropertyDocumentModule {}
