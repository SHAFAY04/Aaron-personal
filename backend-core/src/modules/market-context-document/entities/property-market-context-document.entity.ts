import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, JoinColumn, ManyToOne, OneToOne } from 'typeorm';
import { MediaModel } from '../../media/entities/media.entity';
import { PropertyModel } from '../../property/entities/property.entity';

export enum PropertyMarketContextDocumentStatusEnum {
  ready_for_processing = 10,
  processing = 15,
  completed = 20,
  failed = 30,
}

@Entity(RepositoryConstants.PropertyMarketContextDocument.alias)
export class PropertyMarketContextDocumentModel extends BaseModel {
  @Column({
    name: 'status',
    nullable: false,
    type: 'enum',
    enum: PropertyMarketContextDocumentStatusEnum,
    default: PropertyMarketContextDocumentStatusEnum.ready_for_processing,
  })
  status: PropertyMarketContextDocumentStatusEnum;

  @Column({ name: 'key', nullable: true })
  key: string;

  @Column({ name: 'media_id', nullable: false })
  mediaId: number;

  @Column({ name: 'property_id', nullable: true })
  propertyId: number | null;

  @ManyToOne(
    () => PropertyModel,
    (property) => property.propertyMarketContextDocuments,
  )
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;

  @OneToOne(() => MediaModel)
  @JoinColumn({ name: 'media_id' })
  media: MediaModel;
}
