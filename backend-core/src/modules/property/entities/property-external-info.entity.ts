import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';

export enum SourceTypeEnum {
  scraper = 10,
  web = 20,
}

export enum ExternalInfoStatusEnum {
  active = 10,
  fetching = 20,
  failed = 30,
  inactive = 40,
}

@Entity(RepositoryConstants.ExternalInfo.alias)
export class ExternalInfoModel extends BaseModel {
  @Column({
    name: 'data',
    nullable: true,
    type: 'jsonb',
  })
  data: object;

  @Column({
    name: 'raw_data',
    nullable: true,
    type: 'jsonb',
  })
  rawData: object;

  /** Assessor parcel page URL from scraper JSON root `sourceUrl`. */
  @Column({ name: 'source_url', type: 'varchar', nullable: true })
  sourceUrl: string | null;

  @Column({
    name: 'source_type',
    nullable: false,
    type: 'enum',
    enum: SourceTypeEnum,
  })
  sourceType: SourceTypeEnum;

  @Column({
    name: 'status',
    nullable: false,
    type: 'enum',
    enum: ExternalInfoStatusEnum,
  })
  status: ExternalInfoStatusEnum;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.externalInfos)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
