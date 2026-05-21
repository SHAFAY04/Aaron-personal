import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { ZoneDetailsResponseDto } from '../zoneomics.response';
import { Column, Entity, Index } from 'typeorm';

@Entity(RepositoryConstants.Zoneomics.alias)
export class ZoneomicsModel extends BaseModel {
  /** Normalized lookup key (trim + lowercase). */
  @Column({ name: 'address', type: 'varchar' })
  address: string;

  @Column({ name: 'latitude', type: 'double precision' })
  latitude: number;

  @Column({ name: 'longitude', type: 'double precision' })
  longitude: number;

  @Column({ name: 'raw_data', type: 'jsonb' })
  rawData: object;

  @Column({ name: 'data', type: 'jsonb' })
  data: ZoneDetailsResponseDto;
}
