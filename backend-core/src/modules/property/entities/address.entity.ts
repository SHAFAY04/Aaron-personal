import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, OneToMany } from 'typeorm';
import { PropertyInfoModel } from './property-info.entity';
import { OwnerInfoModel } from './owner-info.entity';

@Entity(RepositoryConstants.Address.alias)
export class AddressModel extends BaseModel {
  @Column({ name: 'address', nullable: true })
  address: string;

  @Column({ name: 'address_format', nullable: true })
  addressFormat: string;

  @Column({ name: 'carrier_route', nullable: true })
  carrierRoute: string;

  @Column({ name: 'city', nullable: true })
  city: string;

  @Column({ name: 'county', nullable: true })
  county: string;

  @Column({ name: 'congressional_district', nullable: true })
  congressionalDistrict: string;

  @Column({ name: 'fips', nullable: true })
  fips: string;

  @Column({ name: 'house', nullable: true })
  house: string;

  @Column({ name: 'jurisdiction', nullable: true })
  jurisdiction: string;

  @Column({ name: 'label', nullable: true })
  label: string;

  @Column({ name: 'pre_direction', nullable: true })
  preDirection: string;

  @Column({ name: 'state', nullable: true })
  state: string;

  @Column({ name: 'street', nullable: true })
  street: string;

  @Column({ name: 'street_type', nullable: true })
  streetType: string;

  @Column({ name: 'unit', nullable: true })
  unit: string;

  @Column({ name: 'unit_type', nullable: true })
  unitType: string;

  @Column({ name: 'zip', nullable: true })
  zip: string;

  @Column({ name: 'zip4', nullable: true })
  zip4: string;

  @OneToMany(() => PropertyInfoModel, (propertyInfo) => propertyInfo.address)
  propertyInfos: PropertyInfoModel[];

  @OneToMany(() => OwnerInfoModel, (ownerInfo) => ownerInfo.mailAddress)
  ownerInfos: OwnerInfoModel[];
}
