import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { PropertyModel } from '../../property/entities/property.entity';
import { BaseModel } from 'src/modules/base/base.entity';

export enum ReportStatusEnum {
  failed = 10,
  draft = 20,
  ready = 30,
  completed = 40,
}

@Entity(RepositoryConstants.PropertyReport.alias)
export class PropertyReportModel extends BaseModel {
  @Column({ name: 'html_content', nullable: true })
  htmlContent: string;

  @Column({ name: 'version', nullable: false })
  version: number;

  @Column({
    name: 'status',
    nullable: false,
    type: 'enum',
    enum: ReportStatusEnum,
    default: ReportStatusEnum.completed,
  })
  reportStatus: ReportStatusEnum;

  @Column({ name: 'is_custom', nullable: false, default: false })
  isCustom: boolean;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.propertyReports)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
