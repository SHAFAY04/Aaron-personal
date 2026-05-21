import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertySwotModel } from './entities/property-swot.entity';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { PropertySwotController } from './property-swot.controller';
import { PropertySwotService } from './property-swot.service';
import { OpenaiManagerModule } from '../openai-manager/openai-manager.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PropertySwotModel, PropertyModel, PropertyViewModel]),
    OpenaiManagerModule,
  ],
  controllers: [PropertySwotController],
  providers: [PropertySwotService],
  exports: [PropertySwotService],
})
export class PropertySwotModule {}
