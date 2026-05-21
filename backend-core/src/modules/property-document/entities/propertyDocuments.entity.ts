import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, JoinColumn, ManyToOne, OneToOne } from 'typeorm';
import { MediaModel } from '../../media/entities/media.entity';
import { PropertyViewData } from '../../property/entities/property-view.entity';
import { PropertyModel } from '../../property/entities/property.entity';

export enum PropertyDocumentStatusEnum {
  ready_for_processing = 10,
  processing=15,
  completed = 20,
}

@Entity(RepositoryConstants.PropertyDocument.alias)
export class PropertyDocumentModel extends BaseModel {
  @Column({
    name: 'status',
    nullable: false,
    type: 'enum',
    enum: PropertyDocumentStatusEnum,
    default: PropertyDocumentStatusEnum.ready_for_processing,
  })
  status: PropertyDocumentStatusEnum;

  // @Column({ name: 'raw_data', type: 'jsonb', nullable: true })
  // rawData: any;

  @Column({ name: 'key', nullable: true })
  key: string;

  @Column({ name: 'media_id', nullable: false })
  mediaId: number;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.propertyDocuments)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;

  @OneToOne(() => MediaModel)
  @JoinColumn({ name: 'media_id' })
  media: MediaModel;
}
