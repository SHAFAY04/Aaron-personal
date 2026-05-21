import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';
import { AddressModel } from './address.entity';
// import { AddressModel } from './address.entity';

@Entity(RepositoryConstants.PropertyInfo.alias)
export class PropertyInfoModel extends BaseModel {
  @Column({
    name: 'air_conditioning_available',
    nullable: false,
    default: false,
  })
  airConditioningAvailable: boolean;

  @Column({ name: 'air_conditioning_type', nullable: true })
  airConditioningType: string;

  @Column({ name: 'attic', nullable: false, default: false })
  attic: boolean;

  @Column({ name: 'basement_finished_percent', nullable: true, type: 'float' })
  basementFinishedPercent: number;

  @Column({
    name: 'basement_square_feet',
    nullable: false,
    type: 'int',
    default: 0,
  })
  basementSquareFeet: number;

  @Column({
    name: 'basement_square_feet_finished',
    nullable: false,
    type: 'int',
    default: 0,
  })
  basementSquareFeetFinished: number;

  @Column({
    name: 'basement_square_feet_unfinished',
    nullable: false,
    type: 'int',
    default: 0,
  })
  basementSquareFeetUnfinished: number;

  @Column({ name: 'basement_type', nullable: true })
  basementType: string;

  @Column({ name: 'bathrooms', nullable: true, type: 'int' })
  bathrooms: number;

  @Column({ name: 'bedrooms', nullable: true, type: 'int' })
  bedrooms: number;

  @Column({ name: 'breezeway', nullable: false, default: false })
  breezeway: boolean;

  @Column({ name: 'building_condition', nullable: true })
  buildingCondition: string;

  @Column({
    name: 'building_square_feet',
    nullable: false,
    type: 'int',
    default: 0,
  })
  buildingSquareFeet: number;

  @Column({ name: 'buildings_count', nullable: false, type: 'int', default: 0 })
  buildingsCount: number;

  @Column({ name: 'carport', nullable: false, default: false })
  carport: boolean;

  @Column({ name: 'construction', nullable: true })
  construction: string;

  @Column({ name: 'deck', nullable: false, default: false })
  deck: boolean;

  @Column({ name: 'deck_area', nullable: false, type: 'int', default: 0 })
  deckArea: number;

  @Column({ name: 'feature_balcony', nullable: false, default: false })
  featureBalcony: boolean;

  @Column({ name: 'fireplace', nullable: false, default: false })
  fireplace: boolean;

  @Column({ name: 'fireplaces', nullable: true, type: 'int' })
  fireplaces: number;

  @Column({
    name: 'garage_square_feet',
    nullable: false,
    type: 'int',
    default: 0,
  })
  garageSquareFeet: number;

  @Column({ name: 'garage_type', nullable: true })
  garageType: string;

  @Column({ name: 'heating_fuel_type', nullable: true })
  heatingFuelType: string;

  @Column({ name: 'heating_type', nullable: true })
  heatingType: string;

  @Column({ name: 'hoa', nullable: true })
  hoa: string;

  @Column({ name: 'interior_structure', nullable: true })
  interiorStructure: string;

  @Column({ name: 'latitude', nullable: true, type: 'float' })
  latitude: number;

  @Column({
    name: 'living_square_feet',
    nullable: false,
    type: 'int',
    default: 0,
  })
  livingSquareFeet: number;

  @Column({ name: 'longitude', nullable: true, type: 'float' })
  longitude: number;

  @Column({ name: 'lot_square_feet', nullable: false, type: 'int', default: 0 })
  lotSquareFeet: number;

  @Column({ name: 'parcel_account_number', nullable: true })
  parcelAccountNumber: string;

  @Column({ name: 'parking_spaces', nullable: false, type: 'int', default: 0 })
  parkingSpaces: number;

  @Column({
    name: 'partial_bathrooms',
    nullable: false,
    type: 'int',
    default: 0,
  })
  partialBathrooms: number;

  @Column({ name: 'patio', nullable: false, default: false })
  patio: boolean;

  @Column({ name: 'patio_area', nullable: true })
  patioArea: string;

  @Column({
    name: 'plumbing_fixtures_count',
    nullable: false,
    type: 'int',
    default: 0,
  })
  plumbingFixturesCount: number;

  @Column({ name: 'pool', nullable: false, default: false })
  pool: boolean;

  @Column({ name: 'pool_area', nullable: false, type: 'int', default: 0 })
  poolArea: number;

  @Column({ name: 'porch_area', nullable: true })
  porchArea: string;

  @Column({ name: 'porch_type', nullable: true })
  porchType: string;

  @Column({
    name: 'price_per_square_foot',
    nullable: false,
    type: 'float',
    default: 0,
  })
  pricePerSquareFoot: number;

  @Column({ name: 'property_use', nullable: true })
  propertyUse: string;

  @Column({ name: 'property_use_code', nullable: true, type: 'int' })
  propertyUseCode: number;

  @Column({ name: 'roof_construction', nullable: true })
  roofConstruction: string;

  @Column({ name: 'roof_material', nullable: true })
  roofMaterial: string;

  @Column({ name: 'rooms_count', nullable: false, type: 'int', default: 0 })
  roomsCount: number;

  @Column({ name: 'rv_parking', nullable: false, default: false })
  rvParking: boolean;

  @Column({ name: 'safety_fire_sprinklers', nullable: false, default: false })
  safetyFireSprinklers: boolean;

  @Column({ name: 'stories', nullable: true, type: 'int' })
  stories: number;

  @Column({
    name: 'tax_exemption_homeowner_flag',
    nullable: false,
    default: false,
  })
  taxExemptionHomeownerFlag: boolean;

  @Column({ name: 'units_count', nullable: false, type: 'int', default: 0 })
  unitsCount: number;

  @Column({ name: 'utilities_sewage_usage', nullable: true })
  utilitiesSewageUsage: string;

  @Column({ name: 'utilities_water_source', nullable: true })
  utilitiesWaterSource: string;

  @Column({ name: 'year_built', nullable: true, type: 'int' })
  yearBuilt: number;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @Column({ name: 'address_id', nullable: true })
  addressId: number;

  @ManyToOne(() => PropertyModel, (property) => property.propertyInfos)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;

  @ManyToOne(() => AddressModel, (address) => address.propertyInfos, {
    cascade: true,
  })
  @JoinColumn({ name: 'address_id' })
  address: AddressModel;
}
