import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';

@Entity(RepositoryConstants.LinkedPropertyInfo.alias)
export class LinkedPropertyInfoModel extends BaseModel {
  @Column({ name: 'ids', nullable: false, type: 'jsonb', default: [] })
  ids: number[] | string[];

  @Column({
    name: 'purchased_last_12_mos',
    nullable: false,
    type: 'int',
    default: 0,
  })
  purchasedLast12mos: number;

  @Column({
    name: 'purchased_last_6_mos',
    nullable: false,
    type: 'int',
    default: 0,
  })
  purchasedLast6mos: number;

  @Column({ name: 'total_equity', nullable: true })
  totalEquity: string;

  @Column({ name: 'total_mortgage_balance', nullable: true })
  totalMortgageBalance: string;

  @Column({ name: 'total_owned', nullable: true })
  totalOwned: string;

  @Column({ name: 'total_value', nullable: true })
  totalValue: string;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.linkedPropertyInfos)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
