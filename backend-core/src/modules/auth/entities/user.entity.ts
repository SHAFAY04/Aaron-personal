import { Column, Entity, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';
import { UserDeviceModel } from './user-device.entity';
import { BaseModel } from 'src/modules/base/base.entity';
import { RepositoryConstants } from 'src/constants/repository.constant';
import { UserRoleModel } from './user-role.entity';
import { MediaModel } from 'src/modules/media/entities/media.entity';
// import { NotificationModel } from 'src/modules/notification/entities/notification.entity';

@Entity(RepositoryConstants.User.alias)
export class UserModel extends BaseModel {
  @Column({
    name: 'fullname',
    nullable: false,
  })
  fullname: string;

  @Column({
    name: 'email',
    nullable: false,
  })
  email: string;

  @Column({
    name: 'password',
    nullable: false,
  })
  @Exclude()
  password: string;

  @Column({
    name: 'is_active',
    default: true,
    nullable: false,
  })
  isActive: boolean;

  @Column({
    name: 'last_active',
    type: 'timestamptz',
    nullable: true,
  })
  lastActive: Date;

  @Column({
    name: 'is_email_verified',
    default: false,
    nullable: false,
  })
  isEmailVerified: string;

  @Column({
    name: 'email_verification_otp',
    nullable: true,
  })
  emailVerificationOTP: string;

  @Column({
    name: 'email_verification_otp_expiry',
    type: 'timestamptz',
    nullable: true,
  })
  emailVerificationOTPExpiry: Date;

  @OneToMany(() => UserDeviceModel, (userDevice) => userDevice.user)
  userDevices: UserDeviceModel[];

  @OneToMany(() => MediaModel, (mediaModel) => mediaModel.user)
  userMedia: MediaModel[];

  @OneToMany(() => UserRoleModel, (userRole) => userRole.User, {
    cascade: true,
  })
  userRoles: UserRoleModel[];

  // @OneToMany(() => NotificationModel, (notification) => notification.User)
  // Notifications: NotificationModel[];
}
