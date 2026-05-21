import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';

@Entity(RepositoryConstants.Demographic.alias)
export class DemographicModel extends BaseModel {
  @Column({ name: 'fmr_efficiency', nullable: true })
  fmrEfficiency: string;

  @Column({ name: 'fmr_four_bedroom', nullable: true })
  fmrFourBedroom: string;

  @Column({ name: 'fmr_one_bedroom', nullable: true })
  fmrOneBedroom: string;

  @Column({ name: 'fmr_three_bedroom', nullable: true })
  fmrThreeBedroom: string;

  @Column({ name: 'fmr_two_bedroom', nullable: true })
  fmrTwoBedroom: string;

  @Column({ name: 'fmr_year', nullable: true })
  fmrYear: string;

  @Column({ name: 'hud_area_code', nullable: true })
  hudAreaCode: string;

  @Column({ name: 'hud_area_name', nullable: true })
  hudAreaName: string;

  @Column({ name: 'median_income', nullable: true })
  medianIncome: string;

  @Column({ name: 'suggested_rent', nullable: true })
  suggestedRent: string;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.demographics)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
