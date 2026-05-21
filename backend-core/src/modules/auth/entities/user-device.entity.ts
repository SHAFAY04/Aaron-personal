import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { UserModel } from './user.entity';
import { RepositoryConstants } from 'src/constants/repository.constant';
import { BaseModel } from 'src/modules/base/base.entity';

@Entity(RepositoryConstants.UserDevice.alias)
export class UserDeviceModel extends BaseModel {
  @Column({
    name: 'access_token',
    nullable: false,
  })
  accessToken: string;

  @Column({
    name: 'access_token_expiry',
    type: 'timestamptz',
    nullable: false,
  })
  accessTokenExpiry: Date;

  @Column({
    name: 'refresh_token',
    nullable: false,
  })
  refreshToken: string;

  @Column({
    name: 'refresh_token_expiry',
    type: 'timestamptz',
    nullable: false,
  })
  refreshTokenExpiry: Date;

  @Column({
    name: 'device_code',
    nullable: true,
  })
  deviceCode: string;

  @Column({
    name: 'fcm_token',
    nullable: true,
  })
  fcmToken: string;

  @Column({
    name: 'user_id',
    nullable: false,
  })
  userId: number;

  @ManyToOne(() => UserModel, (user) => user.userDevices)
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user: UserModel;
}
