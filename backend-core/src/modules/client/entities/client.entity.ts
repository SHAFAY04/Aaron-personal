import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { Column, Entity, Index } from 'typeorm';

@Entity(RepositoryConstants.Client.alias)
@Index('UQ_client_email_active', ['email'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
export class ClientModel extends BaseModel {
  @Column({ name: 'email', type: 'varchar', length: 320 })
  email: string;

  @Column({ name: 'name', type: 'varchar', length: 500 })
  name: string;
}
