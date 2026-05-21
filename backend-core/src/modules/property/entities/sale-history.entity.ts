import { RepositoryConstants } from 'src/constants/repository.constant';
import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { PropertyModel } from './property.entity';
import { BaseModel } from 'src/modules/base/base.entity';

@Entity(RepositoryConstants.SaleHistory.alias)
export class SaleHistoryModel extends BaseModel {
  @Column({ name: 'book', nullable: true })
  book: string;

  @Column({ name: 'page', nullable: true })
  page: string;

  @Column({ name: 'document_number', nullable: true })
  documentNumber: string;

  @Column({ name: 'arms_length', nullable: false, default: false })
  armsLength: boolean;

  @Column({ name: 'buyer_names', nullable: true })
  buyerNames: string;

  @Column({ name: 'document_type', nullable: true })
  documentType: string;

  @Column({ name: 'document_type_code', nullable: true })
  documentTypeCode: string;

  @Column({ name: 'down_payment', nullable: true, type: 'float' })
  downPayment: number;

  @Column({ name: 'ltv', nullable: true, type: 'float' })
  ltv: number;

  @Column({ name: 'owner_individual', nullable: false, default: false })
  ownerIndividual: boolean;

  @Column({ name: 'purchase_method', nullable: true })
  purchaseMethod: string;

  @Column({ name: 'recording_date', nullable: true, type: 'timestamptz' })
  recordingDate: Date;

  @Column({ name: 'sale_amount', nullable: true, type: 'float' })
  saleAmount: number;

  @Column({ name: 'sale_date', nullable: true, type: 'timestamptz' })
  saleDate: Date;

  @Column({ name: 'seller_names', nullable: true })
  sellerNames: string;

  @Column({ name: 'seq_no', nullable: true, type: 'int' })
  seqNo: number;

  @Column({ name: 'transaction_type', nullable: true })
  transactionType: string;

  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @ManyToOne(() => PropertyModel, (property) => property.saleHistories)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
