import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';
import { UserModel } from './user.entity';

export enum RoleTypeEnum {
  Admin = 'Admin',
  Maintenance_Supervisor = 'Maintenance_Supervisor',
  Maintenance_Team_Member = 'Maintenance_Team_Member',
  Customer = 'Customer',
  Guest = 'Guest',
}

@Entity(RepositoryConstants.UserRole.alias)
export class UserRoleModel extends BaseModel {
  @Column({
    name: 'type',
    nullable: false,
    default: RoleTypeEnum.Customer,
    type: 'enum',
    enum: RoleTypeEnum,
  })
  Type: RoleTypeEnum;

  @Column({
    name: 'user_id',
    nullable: false,
  })
  UserId: number;

  @ManyToOne(() => UserModel, (user) => user.userRoles)
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  User: UserModel;
}
