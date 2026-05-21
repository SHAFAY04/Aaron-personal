import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';

@Entity(RepositoryConstants.TaxInfo.alias)
export class TaxInfoModel extends BaseModel {
  @Column({
    name: 'assessed_improvement_value',
    nullable: false,
    type: 'float',
    default: 0,
  })
  assessedImprovementValue: number;

  @Column({
    name: 'assessed_land_value',
    nullable: false,
    type: 'float',
    default: 0,
  })
  assessedLandValue: number;

  @Column({
    name: 'assessed_value',
    nullable: false,
    type: 'float',
    default: 0,
  })
  assessedValue: number;

  @Column({ name: 'assessment_year', nullable: false, type: 'int' })
  assessmentYear: number;

  @Column({ name: 'estimated_value', nullable: true, type: 'float' })
  estimatedValue: number;

  @Column({
    name: 'market_improvement_value',
    nullable: false,
    type: 'float',
    default: 0,
  })
  marketImprovementValue: number;

  @Column({
    name: 'market_land_value',
    nullable: false,
    type: 'float',
    default: 0,
  })
  marketLandValue: number;

  @Column({ name: 'market_value', nullable: false, type: 'float', default: 0 })
  marketValue: number;

  @Column({ name: 'real_estate_property_id', nullable: false, type: 'bigint' })
  realEstatePropertyId: number;

  @Column({ name: 'tax_amount', nullable: true })
  taxAmount: string;

  @Column({ name: 'tax_delinquent_year', nullable: true, type: 'int' })
  taxDelinquentYear: number;

  @Column({ name: 'year', nullable: false, type: 'int' })
  year: number;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.taxInfos)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
