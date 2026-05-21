import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, Unique } from 'typeorm';
import { PropertyViewSectionEnum } from '../enums/property-view-section.enum';

@Entity(RepositoryConstants.CustomField.alias)
@Unique(['keyName', 'section'])
export class CustomFieldModel extends BaseModel {
  @Column({ name: 'key_name', type: 'text', nullable: false })
  keyName: string;

  @Column({
    name: 'section',
    type: 'enum',
    enum: PropertyViewSectionEnum,
    nullable: false,
  })
  section: PropertyViewSectionEnum;
}
