import { Module } from '@nestjs/common';
import { PropertyMapController } from './property-map.controller';
import { PropertyMapService } from './property-map.service';
import { PropertyHelperModule } from '../property-helper/property-helper.module';

@Module({
  imports:[PropertyHelperModule],
  controllers: [PropertyMapController],
  providers: [PropertyMapService]
})
export class PropertyMapModule {}
