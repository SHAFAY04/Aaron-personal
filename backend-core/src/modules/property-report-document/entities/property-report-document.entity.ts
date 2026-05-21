import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { MediaModel } from 'src/modules/media/entities/media.entity';
import { PropertyReportModel } from 'src/modules/property-report/entities/property-report.entity';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
} from 'typeorm';

@Entity(RepositoryConstants.PropertyReportDocument.alias)
@Index('UQ_property_report_document_report_version_active', ['propertyReportId', 'version'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
export class PropertyReportDocumentModel extends BaseModel {
  /** Mirrors PropertyReport.version at the time this PDF snapshot was stored. */
  @Column({ name: 'version', type: 'int' })
  version: number;

  @Column({ name: 'property_address_snapshot', type: 'varchar', length: 2000 })
  propertyAddressSnapshot: string;

  @Column({ name: 'report_type_snapshot', type: 'varchar', length: 64 })
  reportTypeSnapshot: string;

  @Column({ name: 'report_title_snapshot', type: 'varchar', length: 500 })
  reportTitleSnapshot: string;

  @Column({ name: 'property_report_id' })
  propertyReportId: number;

  @Column({ name: 'media_id' })
  mediaId: number;

  @ManyToOne(() => PropertyReportModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'property_report_id' })
  propertyReport: PropertyReportModel;

  @OneToOne(() => MediaModel)
  @JoinColumn({ name: 'media_id' })
  media: MediaModel;
}
