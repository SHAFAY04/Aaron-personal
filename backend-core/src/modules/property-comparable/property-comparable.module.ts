import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyComparableModel } from './entities/property-comparable.entity';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { PropertyComparableService } from './property-comparable.service';
import { PropertyComparableController } from './property-comparable.controller';
import { RealestateapiModule } from '../realestateapi/realestateapi.module';
import { PropertyHelperModule } from '../property-helper/property-helper.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PropertyComparableModel, PropertyModel, PropertyViewModel]),
    RealestateapiModule,
    PropertyHelperModule,
  ],
  controllers: [PropertyComparableController],
  providers: [PropertyComparableService],
  exports: [PropertyComparableService],
})
export class PropertyComparableModule {}
