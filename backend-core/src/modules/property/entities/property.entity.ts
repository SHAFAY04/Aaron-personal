import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, OneToMany, OneToOne } from 'typeorm';
import { DemographicModel } from './demographic.entity';
import { LastSaleModel } from './last-sale.entity';
import { LinkedPropertyInfoModel } from './linked-property-info.entity';
import { LotInfoModel } from './lot-info.entity';
import { OwnerInfoModel } from './owner-info.entity';
import { PropertyInfoModel } from './property-info.entity';
import { TaxInfoModel } from './tax-info.entity';
import { SaleHistoryModel } from './sale-history.entity';
import { ParcelBoundaryModel } from './parcel-boundary.entity';
import { PropertyReportModel } from '../../property-report/entities/property-report.entity';
import { ExternalInfoModel } from './property-external-info.entity';
import { PropertyViewModel } from './property-view.entity';
import { PropertyComparableModel } from '../../property-comparable/entities/property-comparable.entity';
import { PropertyDocumentModel } from '../../property-document/entities/propertyDocuments.entity';
import { PropertyMarketContextDocumentModel } from '../../market-context-document/entities/property-market-context-document.entity';
import { PropertySwotModel } from '../../property-swot/entities/property-swot.entity';

@Entity(RepositoryConstants.Property.alias)
export class PropertyModel extends BaseModel {
  @Column({ name: 'real_estate_property_id', nullable: false, type: 'bigint' })
  realEstatePropertyId: number;

  @Column({ name: 'mfh_2_to_4', nullable: false, default: false })
  MFH2to4: boolean;

  @Column({ name: 'mfh_5_plus', nullable: false, default: false })
  MFH5plus: boolean;

  @Column({ name: 'absentee_owner', nullable: false, default: false })
  absenteeOwner: boolean;

  @Column({ name: 'adjustable_rate', nullable: true })
  adjustableRate: string;

  @Column({ name: 'assumable', nullable: true })
  assumable: boolean;

  @Column({ name: 'auction', nullable: false, default: false })
  auction: boolean;

  @Column({ name: 'equity', nullable: true, type: 'float' })
  equity: number;

  @Column({ name: 'bank_owned', nullable: true })
  bankOwned: boolean;

  @Column({ name: 'cash_buyer', nullable: false, default: false })
  cashBuyer: boolean;

  @Column({ name: 'cash_sale', nullable: false, default: false })
  cashSale: boolean;

  @Column({ name: 'corporate_owned', nullable: false, default: false })
  corporateOwned: boolean;

  @Column({ name: 'death', nullable: false, default: false })
  death: boolean;

  @Column({ name: 'death_transfer', nullable: false, default: false })
  deathTransfer: boolean;

  @Column({ name: 'deed_in_lieu', nullable: false, default: false })
  deedInLieu: boolean;

  @Column({
    name: 'equity_percent',
    nullable: false,
    type: 'float',
    default: 0,
  })
  equityPercent: number;

  @Column({
    name: 'estimated_equity',
    nullable: false,
    type: 'float',
    default: 0,
  })
  estimatedEquity: number;

  @Column({ name: 'estimated_mortgage_balance', nullable: false, default: '0' })
  estimatedMortgageBalance: string;

  @Column({ name: 'estimated_mortgage_payment', nullable: false, default: '0' })
  estimatedMortgagePayment: string;

  @Column({
    name: 'estimated_value',
    nullable: false,
    type: 'float',
    default: 0,
  })
  estimatedValue: number;

  @Column({ name: 'flood_zone', nullable: false, default: false })
  floodZone: boolean;

  @Column({ name: 'flood_zone_description', nullable: true })
  floodZoneDescription: string;

  @Column({ name: 'flood_zone_type', nullable: true })
  floodZoneType: string;

  @Column({ name: 'free_clear', nullable: false, default: false })
  freeClear: boolean;

  @Column({ name: 'high_equity', nullable: false, default: false })
  highEquity: boolean;

  @Column({ name: 'in_state_absentee_owner', nullable: false, default: false })
  inStateAbsenteeOwner: boolean;

  @Column({ name: 'inherited', nullable: false, default: false })
  inherited: boolean;

  @Column({ name: 'investor_buyer', nullable: false, default: false })
  investorBuyer: boolean;

  @Column({ name: 'judgment', nullable: false, default: false })
  judgment: boolean;

  @Column({ name: 'last_sale_date', nullable: true })
  lastSaleDate: string;

  @Column({ name: 'last_sale_price', nullable: true })
  lastSalePrice: string;

  @Column({ name: 'last_update_date', nullable: true, type: 'timestamptz' })
  lastUpdateDate: Date;

  @Column({ name: 'lien', nullable: false, default: false })
  lien: boolean;

  @Column({ name: 'loan_type_code_first', nullable: true })
  loanTypeCodeFirst: string;

  @Column({ name: 'loan_type_code_second', nullable: true })
  loanTypeCodeSecond: string;

  @Column({ name: 'loan_type_code_third', nullable: true })
  loanTypeCodeThird: string;

  @Column({ name: 'maturity_date_first', nullable: true })
  maturityDateFirst: string;

  @Column({ name: 'mls_active', nullable: false, default: false })
  mlsActive: boolean;

  @Column({ name: 'mls_cancelled', nullable: false, default: false })
  mlsCancelled: boolean;

  @Column({ name: 'mls_days_on_market', nullable: true, type: 'int' })
  mlsDaysOnMarket: number;

  @Column({ name: 'mls_failed', nullable: false, default: false })
  mlsFailed: boolean;

  @Column({ name: 'mls_failed_date', nullable: true })
  mlsFailedDate: string;

  @Column({ name: 'mls_has_photos', nullable: false, default: false })
  mlsHasPhotos: boolean;

  @Column({ name: 'mls_last_sale_date', nullable: true })
  mlsLastSaleDate: string;

  @Column({ name: 'mls_last_status_date', nullable: true })
  mlsLastStatusDate: string;

  @Column({ name: 'mls_listing_date', nullable: true })
  mlsListingDate: string;

  @Column({ name: 'mls_listing_price', nullable: true, type: 'float' })
  mlsListingPrice: number;

  @Column({
    name: 'mls_listing_price_per_square_foot',
    nullable: true,
    type: 'float',
  })
  mlsListingPricePerSquareFoot: number;

  @Column({ name: 'mls_pending', nullable: false, default: false })
  mlsPending: boolean;

  @Column({ name: 'mls_sold', nullable: false, default: false })
  mlsSold: boolean;

  @Column({ name: 'mls_sold_price', nullable: true, type: 'float' })
  mlsSoldPrice: number;

  @Column({ name: 'mls_status', nullable: true })
  mlsStatus: string;

  @Column({ name: 'mls_total_updates', nullable: true, type: 'int' })
  mlsTotalUpdates: number;

  @Column({ name: 'mls_type', nullable: true })
  mlsType: string;

  @Column({ name: 'mobile_home', nullable: false, default: false })
  mobileHome: boolean;

  @Column({ name: 'notice_type', nullable: true })
  noticeType: string;

  @Column({
    name: 'open_mortgage_balance',
    nullable: false,
    type: 'float',
    default: 0,
  })
  openMortgageBalance: number;

  @Column({
    name: 'out_of_state_absentee_owner',
    nullable: false,
    default: false,
  })
  outOfStateAbsenteeOwner: boolean;

  @Column({ name: 'owner_occupied', nullable: false, default: false })
  ownerOccupied: boolean;

  @Column({ name: 'pre_foreclosure', nullable: false, default: false })
  preForeclosure: boolean;

  @Column({ name: 'private_lender', nullable: true })
  privateLender: boolean;

  @Column({ name: 'property_type', nullable: false })
  propertyType: string;

  @Column({ name: 'quit_claim', nullable: false, default: false })
  quitClaim: boolean;

  @Column({ name: 'reapi_loaded_at', nullable: true })
  reapi_loaded_at: string;

  @Column({ name: 'sheriffs_deed', nullable: false, default: false })
  sheriffsDeed: boolean;

  @Column({ name: 'spousal_death', nullable: false, default: false })
  spousalDeath: boolean;

  @Column({ name: 'tax_lien', nullable: false, default: false })
  taxLien: boolean;

  @Column({ name: 'trustee_sale', nullable: false, default: false })
  trusteeSale: boolean;

  @Column({ name: 'vacant', nullable: false, default: false })
  vacant: boolean;

  @Column({ name: 'warranty_deed', nullable: false, default: false })
  warrantyDeed: boolean;

  @Column({ name: 'nearby_landmarks', nullable: true })
  nearbyLandmarks: string;

  @Column({ name: 'auction_info', nullable: false, type: 'jsonb', default: {} })
  auctionInfo: Record<string, any>;

  @Column({
    name: 'current_mortgages',
    nullable: false,
    type: 'jsonb',
    default: [],
  })
  currentMortgages: any[];

  @Column({
    name: 'foreclosure_info',
    nullable: false,
    type: 'jsonb',
    default: [],
  })
  foreclosureInfo: any[];

  @Column({ name: 'mls_history', nullable: false, type: 'jsonb', default: [] })
  mlsHistory: any[];

  @Column({ name: 'mls_keywords', nullable: false, type: 'jsonb', default: {} })
  mlsKeywords: Record<string, any>;

  @Column({
    name: 'mortgage_history',
    nullable: false,
    type: 'jsonb',
    default: [],
  })
  mortgageHistory: any[];

  @Column({ name: 'neighborhood', nullable: false, type: 'jsonb', default: {} })
  neighborhood: Record<string, any>;

  @Column({ name: 'schools', nullable: false, type: 'jsonb', default: [] })
  schools: any[];

  // Relations
  @OneToMany(
    () => PropertyReportModel,
    (propertyReports) => propertyReports.property,
    {
      cascade: true,
    },
  )
  propertyReports: PropertyReportModel[];

  @OneToMany(
    () => PropertyViewModel,
    (propertyViews) => propertyViews.property,
    {
      cascade: true,
    },
  )
  propertyViews: PropertyViewModel[];

  @OneToMany(
    () => PropertyDocumentModel,
    (propertyDocuments) => propertyDocuments.property,
    {
      cascade: true,
    },
  )
  propertyDocuments: PropertyDocumentModel[];

  @OneToMany(
    () => PropertyMarketContextDocumentModel,
    (propertyMarketContextDocuments) => propertyMarketContextDocuments.property,
    {
      cascade: true,
    },
  )
  propertyMarketContextDocuments: PropertyMarketContextDocumentModel[];

  @OneToMany(() => DemographicModel, (demographics) => demographics.property, {
    cascade: true,
  })
  demographics: DemographicModel[];

  @OneToMany(() => LastSaleModel, (lastSale) => lastSale.property, {
    cascade: true,
  })
  lastSales: LastSaleModel[];

  @OneToMany(
    () => LinkedPropertyInfoModel,
    (linkedPropertyInfo) => linkedPropertyInfo.property,
    { cascade: true },
  )
  linkedPropertyInfos: LinkedPropertyInfoModel[];

  @OneToMany(() => LotInfoModel, (lotInfo) => lotInfo.property, {
    cascade: true,
  })
  lotInfos: LotInfoModel[];

  @OneToMany(() => OwnerInfoModel, (ownerInfo) => ownerInfo.property, {
    cascade: true,
  })
  ownerInfos: OwnerInfoModel[];

  @OneToMany(() => PropertyInfoModel, (propertyInfo) => propertyInfo.property, {
    cascade: true,
  })
  propertyInfos: PropertyInfoModel[];

  @OneToMany(() => TaxInfoModel, (taxInfo) => taxInfo.property, {
    cascade: true,
  })
  taxInfos: TaxInfoModel[];

  @OneToMany(() => SaleHistoryModel, (saleHistory) => saleHistory.property, {
    cascade: true,
  })
  saleHistories: SaleHistoryModel[];

  @OneToMany(
    () => ParcelBoundaryModel,
    (parcelBoundary) => parcelBoundary.property,
    {
      cascade: true,
    },
  )
  parcelBoundaries: ParcelBoundaryModel[];

  @OneToMany(() => ExternalInfoModel, (externalInfo) => externalInfo.property, {
    cascade: true,
  })
  externalInfos: ExternalInfoModel[];

  @OneToMany(
    () => PropertyComparableModel,
    (comparable) => comparable.property,
    { cascade: true },
  )
  comparables: PropertyComparableModel[];

  @OneToMany(
    () => PropertySwotModel,
    (propertySwots) => propertySwots.property,
    { cascade: true },
  )
  propertySwots: PropertySwotModel[];
}
