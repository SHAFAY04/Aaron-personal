import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';
import { GeoJsonPolygonCoordinates } from 'src/dtos/parcel-boundary-map.dto';

@Entity(RepositoryConstants.ParcelBoundary.alias)
export class ParcelBoundaryModel extends BaseModel {
  @Column({ name: 'parcel_apn', nullable: false })
  parcelApn: string;

  @Column({ name: 'center', nullable: true, type: 'jsonb' })
  center: {
    type: string;
    coordinates: number[];
  };

  @Column({ name: 'parcel_area_sq_ft', nullable: true })
  parcelAreaSqFt: string;

  @Column({ name: 'geometry', nullable: true, type: 'jsonb' })
  geometry: {
    type: string;
    coordinates: GeoJsonPolygonCoordinates;
  };

  @Column({ name: 'raw_data', nullable: false, type: 'jsonb' })
  rawData: Record<string, any>;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.parcelBoundaries)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
