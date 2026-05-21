import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { PropertyReportDocumentModel } from 'src/modules/property-report-document/entities/property-report-document.entity';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { ClientModel } from './client.entity';

@Entity(RepositoryConstants.ClientReportDocument.alias)
@Index(
  'UQ_client_report_document_client_property_active',
  ['clientId', 'propertyReportDocumentId'],
  {
    unique: true,
    where: '"deleted_at" IS NULL',
  },
)
export class ClientReportDocumentModel extends BaseModel {
  @Column({ name: 'sent_at', type: 'timestamptz' })
  sentAt: Date;

  /** Per-client label (e.g. property address); independent of other clients. */
  @Column({
    name: 'report_display_name',
    type: 'varchar',
    length: 2000,
    nullable: true,
  })
  reportDisplayName: string | null;

  @Column({ name: 'client_id' })
  clientId: number;

  @Column({ name: 'property_report_document_id' })
  propertyReportDocumentId: number;

  @ManyToOne(() => ClientModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'client_id' })
  client: ClientModel;

  @ManyToOne(() => PropertyReportDocumentModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'property_report_document_id' })
  propertyReportDocument: PropertyReportDocumentModel;
}
