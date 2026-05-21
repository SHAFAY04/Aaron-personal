import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';

@Entity(RepositoryConstants.LotInfo.alias)
export class LotInfoModel extends BaseModel {
  @Column({ name: 'apn', nullable: true })
  apn: string;

  @Column({ name: 'apn_unformatted', nullable: true })
  apnUnformatted: string;

  @Column({ name: 'census_block', nullable: true })
  censusBlock: string;

  @Column({ name: 'census_block_group', nullable: true })
  censusBlockGroup: string;

  @Column({ name: 'census_tract', nullable: true })
  censusTract: string;

  @Column({ name: 'land_use', nullable: true })
  landUse: string;

  @Column({ name: 'legal_description', nullable: true })
  legalDescription: string;

  @Column({ name: 'legal_section', nullable: true })
  legalSection: string;

  @Column({ name: 'lot_acres', nullable: true })
  lotAcres: string;

  @Column({ name: 'lot_number', nullable: true })
  lotNumber: string;

  @Column({ name: 'lot_square_feet', nullable: true, type: 'int' })
  lotSquareFeet: number;

  @Column({ name: 'lot_depth_feet', nullable: true, type: 'float' })
  lotDepthFeet: number;

  @Column({ name: 'lot_width_feet', nullable: true, type: 'float' })
  lotWidthFeet: number;

  @Column({ name: 'property_class', nullable: true })
  propertyClass: string;

  @Column({ name: 'property_use', nullable: true })
  propertyUse: string;

  @Column({ name: 'subdivision', nullable: true })
  subdivision: string;

  @Column({ name: 'zoning', nullable: true })
  zoning: string;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.lotInfos)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
