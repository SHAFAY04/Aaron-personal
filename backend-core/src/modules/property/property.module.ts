import { Module } from '@nestjs/common';
import { PropertyController } from './property.controller';
import { PropertyService } from './property.service';
import { RealestateapiModule } from '../realestateapi/realestateapi.module';
import { PreciselyModule } from '../precisely/precisely.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyModel } from './entities/property.entity';
import { DemographicModel } from './entities/demographic.entity';
import { LastSaleModel } from './entities/last-sale.entity';
import { LinkedPropertyInfoModel } from './entities/linked-property-info.entity';
import { LotInfoModel } from './entities/lot-info.entity';
import { OwnerInfoModel } from './entities/owner-info.entity';
import { PropertyInfoModel } from './entities/property-info.entity';
import { TaxInfoModel } from './entities/tax-info.entity';
import { SaleHistoryModel } from './entities/sale-history.entity';
import { AddressModel } from './entities/address.entity';
import { ParcelBoundaryModel } from './entities/parcel-boundary.entity';
import { ExternalInfoModel } from './entities/property-external-info.entity';
import { ZoneomicsModule } from '../zoneomics/zoneomics.module';
import { MailModule } from '../mail/mail.module';
import { PropertyViewModel } from './entities/property-view.entity';
import { PropertyDocumentModel } from '../property-document/entities/propertyDocuments.entity';
import { MediaModule } from '../media/media.module';
import { PropertySwotModule } from '../property-swot/property-swot.module';
import { CustomFieldModule } from '../custom-field/custom-field.module';
import { PropertyHelperModule } from '../property-helper/property-helper.module';
import { PropertyComparableModule } from '../property-comparable/property-comparable.module';
import { PropertyReportModule } from '../property-report/property-report.module';
import { WebsearchModule } from '../websearch/websearch.module';
import { OpenaiManagerModule } from '../openai-manager/openai-manager.module';
import { BullmqModule } from '../bullmq/bullmq.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PropertyModel,
      DemographicModel,
      LastSaleModel,
      LinkedPropertyInfoModel,
      LotInfoModel,
      AddressModel,
      OwnerInfoModel,
      PropertyInfoModel,
      TaxInfoModel,
      SaleHistoryModel,
      ParcelBoundaryModel,
      ExternalInfoModel,
      PropertyViewModel,
      PropertyDocumentModel,
    ]),
    RealestateapiModule,
    ZoneomicsModule,
    PreciselyModule,
    MediaModule,
    PropertySwotModule,
    CustomFieldModule,
    PropertyHelperModule,
    PropertyComparableModule,
    PropertyReportModule,
    WebsearchModule,
    OpenaiManagerModule,
    BullmqModule
  ],
  controllers: [PropertyController],
  providers: [PropertyService],
  exports:[PropertyService]
})
export class PropertyModule {}
