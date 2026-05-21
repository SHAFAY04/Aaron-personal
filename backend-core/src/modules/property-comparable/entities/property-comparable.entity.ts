import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { PropertyModel } from '../../property/entities/property.entity';

@Entity(RepositoryConstants.PropertyComparable.alias)
export class PropertyComparableModel extends BaseModel {
  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @Column({ name: 'comparable_id', nullable: false })
  comparableId: number;

  @Column({ name: 'is_active', nullable: false, default: true })
  isActive: boolean;

  @ManyToOne(() => PropertyModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
