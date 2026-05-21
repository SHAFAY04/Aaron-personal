import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyHelperService } from './property-helper.service';
import { RealestateapiModule } from '../realestateapi/realestateapi.module';
import { ZoneomicsModule } from '../zoneomics/zoneomics.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PropertyModel]),
    RealestateapiModule,
    ZoneomicsModule,
  ],
  providers: [PropertyHelperService],
  exports: [PropertyHelperService],
})
export class PropertyHelperModule {}
