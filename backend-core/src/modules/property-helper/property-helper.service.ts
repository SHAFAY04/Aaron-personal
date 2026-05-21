import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PropertyModel } from '../property/entities/property.entity';
import { RealestateapiService } from '../realestateapi/realestateapi.service';
import { PropertyDetailRequest } from '../realestateapi/realestateapi.request';
import { MapToPropertyModel } from 'src/helpers/mapping.helper';
import { ZoneomicsService } from '../zoneomics/zoneomics.service';
import { ParcelBoundaryModel } from '../property/entities/parcel-boundary.entity';
import { PropertyRequest } from '../property/property.request';

@Injectable()
export class PropertyHelperService {
  constructor(
    @InjectRepository(PropertyModel)
    private readonly _propertyModelRepository: Repository<PropertyModel>,
    
    private readonly _realestateapiService: RealestateapiService,
    private readonly _zoneomicsService: ZoneomicsService,
  ) {}

  async fetchPropertyDataV2(
    payload: PropertyRequest,
    checkExisting: boolean = true,
  ) {
    let property: PropertyModel | null = null;

    if ((payload.propertyId || payload.realestatePropertyId) && checkExisting) {
      let whereParams: any = {};
      if (payload.propertyId) whereParams.id = payload.propertyId;
      if (payload.realestatePropertyId)
        whereParams.realEstatePropertyId = payload.realestatePropertyId;
      whereParams.deletedAt = IsNull();

      const queryBuilder =
        this._propertyModelRepository.createQueryBuilder('property');

      property = await queryBuilder
        .leftJoinAndSelect(
          'property.demographics',
          'demographics',
          'demographics.deletedAt IS NULL',
        )
        .leftJoinAndSelect(
          'property.lastSales',
          'lastSales',
          'lastSales.deletedAt IS NULL',
        )
        .leftJoinAndSelect(
          'property.linkedPropertyInfos',
          'linkedPropertyInfos',
          'linkedPropertyInfos.deletedAt IS NULL',
        )
        .leftJoinAndSelect(
          'property.lotInfos',
          'lotInfos',
          'lotInfos.deletedAt IS NULL',
        )
        .leftJoinAndSelect(
          'property.ownerInfos',
          'ownerInfos',
          'ownerInfos.deletedAt IS NULL',
        )
        .leftJoinAndSelect('ownerInfos.mailAddress', 'mailAddress')
        .leftJoinAndSelect(
          'property.propertyInfos',
          'propertyInfos',
          'propertyInfos.deletedAt IS NULL',
        )
        .leftJoinAndSelect('propertyInfos.address', 'address')
        .leftJoinAndSelect(
          'property.taxInfos',
          'taxInfos',
          'taxInfos.deletedAt IS NULL',
        )
        .leftJoinAndSelect(
          'property.saleHistories',
          'saleHistories',
          'saleHistories.deletedAt IS NULL',
        )
        .leftJoinAndSelect(
          'property.parcelBoundaries',
          'parcelBoundaries',
          'parcelBoundaries.deletedAt IS NULL',
        )
        .leftJoinAndSelect(
          'property.propertyReports',
          'propertyReports',
          'propertyReports.deletedAt IS NULL',
        )
        .where(whereParams)
        .getOne();

      if (property) return property;
    }

    let propertyDetailPayload = new PropertyDetailRequest();
    if (payload.apn) propertyDetailPayload.apn = payload.apn;
    if (payload.realestatePropertyId)
      propertyDetailPayload.realestatePropertyId = payload.realestatePropertyId;

    const propertyDetailRaw = await this._realestateapiService.propertyDetail(
      propertyDetailPayload,
    );
    property = MapToPropertyModel(propertyDetailRaw.data);

    try {
      const info = property.propertyInfos?.[0];
      if (info) {
        const zoneomicsData = await this._zoneomicsService.getZoneDetails({
          address: info.address?.label,
          lat: info.latitude,
          lng: info.longitude,
        });

        if (zoneomicsData) {
          (property as any).zoningCode = zoneomicsData.zone_details?.zone_code;
          (property as any).zoningDescription =
            zoneomicsData.zone_details?.zone_name;
          if (zoneomicsData.zone_details) {
            if (property.lotInfos?.[0]) {
              property.lotInfos[0].zoning =
                zoneomicsData.zone_details?.zone_code;
            }
            (property as any).zoningDescription =
              zoneomicsData.zone_details.zone_name;
            (property as any).zoningMemo =
              zoneomicsData.zone_details.zone_guide;
          }
          if (zoneomicsData.parcels?.[0]?.boundary) {
            const visualized =
              await this._zoneomicsService.getPolygonVisualization(
                info.address?.label,
              );

            if (visualized.success && visualized.data.length > 0) {
              const parcelData = visualized.data[0];

              const boundaryModel = new ParcelBoundaryModel();

              boundaryModel.geometry = {
                type: 'Polygon',
                coordinates: parcelData.boundary,
              } as any;

              boundaryModel.center = {
                type: 'Point',
                coordinates: [parcelData.centroid[1], parcelData.centroid[0]],
              } as any;

              boundaryModel.parcelApn = property.lotInfos?.[0]?.apn || 'N/A';
              boundaryModel.rawData = zoneomicsData.parcels[0];
              boundaryModel.propertyId = property.id;
              property.parcelBoundaries = [boundaryModel];
              console.log('✅ Boundary assigned to Property object');
            }
          }
          if (zoneomicsData.permitted_land_uses?.as_of_right) {
            (property as any).permittedUses =
              zoneomicsData.permitted_land_uses.as_of_right;
          }
        }
      }
    } catch (error: any) {
      console.error('Zoneomics integration failed:', error.message);
    }

    const firstInfo = property.propertyInfos?.[0];
    const firstLot = property.lotInfos?.[0];
    if (
      firstInfo &&
      !firstInfo.pricePerSquareFoot &&
      firstLot?.lotSquareFeet &&
      property.lastSalePrice
    ) {
      firstInfo.pricePerSquareFoot =
        Number(property.lastSalePrice) / firstLot.lotSquareFeet;
    }

    try {
      property = await this.saveProperty(property);
    } catch (error: any) {
      console.log('Property save failed:', error.message);
    }

    return property;
  }

  async saveProperty(property: PropertyModel) {
    property = await this._propertyModelRepository.save(property);
    return property;
  }
}
