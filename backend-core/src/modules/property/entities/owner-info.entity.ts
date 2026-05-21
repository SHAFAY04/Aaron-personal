import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';
import { AddressModel } from './address.entity';
// import { AddressModel } from './address.entity';

@Entity(RepositoryConstants.OwnerInfo.alias)
export class OwnerInfoModel extends BaseModel {
  @Column({ name: 'absentee_owner', nullable: false, default: false })
  absenteeOwner: boolean;

  @Column({ name: 'company_name', nullable: true })
  companyName: string;

  @Column({ name: 'corporate_owned', nullable: false, default: false })
  corporateOwned: boolean;

  @Column({ name: 'equity', nullable: true, type: 'float' })
  equity: number;

  @Column({ name: 'in_state_absentee_owner', nullable: false, default: false })
  inStateAbsenteeOwner: boolean;

  @Column({
    name: 'out_of_state_absentee_owner',
    nullable: false,
    default: false,
  })
  outOfStateAbsenteeOwner: boolean;

  @Column({ name: 'owner1_first_name', nullable: true })
  owner1FirstName: string;

  @Column({ name: 'owner1_full_name', nullable: true })
  owner1FullName: string;

  @Column({ name: 'owner1_last_name', nullable: true })
  owner1LastName: string;

  @Column({ name: 'owner1_type', nullable: true })
  owner1Type: string;

  @Column({ name: 'owner2_first_name', nullable: true })
  owner2FirstName: string;

  @Column({ name: 'owner2_full_name', nullable: true })
  owner2FullName: string;

  @Column({ name: 'owner2_last_name', nullable: true })
  owner2LastName: string;

  @Column({ name: 'owner2_type', nullable: true })
  owner2Type: string;

  @Column({ name: 'owner_occupied', nullable: false, default: false })
  ownerOccupied: boolean;

  @Column({ name: 'ownership_length', nullable: true, type: 'int' })
  ownershipLength: number;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @Column({ name: 'mail_address_id', nullable: true })
  mailAddressId: number;

  @ManyToOne(() => PropertyModel, (property) => property.ownerInfos)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;

  @ManyToOne(() => AddressModel, (mailAddress) => mailAddress.ownerInfos, {
    cascade: true,
  })
  @JoinColumn({ name: 'mail_address_id' })
  mailAddress: AddressModel;
}
