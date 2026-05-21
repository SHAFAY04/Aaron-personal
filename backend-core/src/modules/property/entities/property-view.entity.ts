import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { ConflictsResult } from 'src/helpers/web-data-conflict.helper';
import {
  ComparablePropertyResponse,
  PropertyDetailCoreResponse,
} from '../property.response';
import {
  DocumentDataBlockDto,
  PropertyWebDataMap,
} from '../dtos/property-view-tagged.dto';
import { PropertyModel } from './property.entity';
import { ExternalInfoStatusEnum } from './property-external-info.entity';

/**
 * JSONB payload for `property_view.data`.
 * Core groups align with {@link PropertyDetailCoreResponse}; conflicts with {@link ConflictsResult}.
 */
export interface PropertyViewData {
  core: PropertyDetailCoreResponse;
  /** Keyed web blocks ({@link PropertyWebDataMap}) or legacy flat record. */
  webData?: PropertyWebDataMap | Record<string, unknown>;
  documentData?: Record<string, DocumentDataBlockDto>;
  conflicts?: ConflictsResult;
  comparableListing?: ComparablePropertyResponse[];
  isAssessorDataFetched?: boolean;
  isWebDataFetched?: boolean;
  assessorStatus?: ExternalInfoStatusEnum;
  webSearchStatus?: ExternalInfoStatusEnum;
}

@Entity(RepositoryConstants.PropertyView.alias)
export class PropertyViewModel extends BaseModel {
  @Column({ name: 'property_id', nullable: false })
  propertyId: number;

  @Column({ name: 'data', type: 'jsonb', nullable: false })
  data: PropertyViewData;

  /** Denormalized title-case value derived from JSON when saving; `data` is not modified. */
  @Column({ name: 'property_type', type: 'varchar', nullable: true })
  propertyType: string | null;

  /** True when `data.conflicts.fields.length > 0` at save time. */
  @Column({
    name: 'has_conflicts',
    type: 'boolean',
    nullable: false,
    default: false,
  })
  hasConflicts: boolean;

  /** True after comparable listing has been fetched via /property-comparable/comparable-listing. */
  @Column({
    name: 'is_comparable_fetched',
    type: 'boolean',
    nullable: false,
    default: false,
  })
  isComparableFetched: boolean;

  @ManyToOne(() => PropertyModel, (property) => property.propertyViews)
  @JoinColumn({ name: 'property_id' })
  property: PropertyModel;
}
