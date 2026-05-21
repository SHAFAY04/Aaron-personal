import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { PropertyModel } from '../../property/entities/property.entity';

@Entity(RepositoryConstants.PropertySwot.alias)
export class PropertySwotModel extends BaseModel {
  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @Column({ name: 'strengths', type: 'text', array: true, default: [] })
  strengths: string[];

  @Column({ name: 'weaknesses', type: 'text', array: true, default: [] })
  weaknesses: string[];

  @Column({ name: 'opportunities', type: 'text', array: true, default: [] })
  opportunities: string[];

  @Column({ name: 'threats', type: 'text', array: true, default: [] })
  threats: string[];

  @Column({ name: 'summary', type: 'text', nullable: true })
  summary: string | null;

  @Column({ name: 'instructions', type: 'text', nullable: true })
  instructions: string | null;

  @Column({ name: 'is_custom', default: false })
  isCustom: boolean;

  @Column({ name: 'is_active', default: false })
  isActive: boolean;

  @ManyToOne(() => PropertyModel, (property) => property.propertySwots)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
