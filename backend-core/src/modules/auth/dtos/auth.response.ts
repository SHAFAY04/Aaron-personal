import { ApiProperty } from '@nestjs/swagger';
import { RoleTypeEnum, UserRoleModel } from '../entities/user-role.entity';
import { UserModel } from '../entities/user.entity';

export class LoginResponse {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  accessTokenExpiry: Date;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty()
  refreshTokenExpiry: Date;

  @ApiProperty()
  isFirstTimeLogin: boolean;
}

export class UserResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  fullname: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  lastActive: Date;

  @ApiProperty()
  roles: RoleTypeEnum[];
}

export class AuthDto {
  public userId: number;
  public user: UserModel;
  public roles: RoleTypeEnum[];

  constructor(userId: number, user?: UserModel, roles?: RoleTypeEnum[]) {
    this.userId = userId;
    if (user) this.user = user;
    if (roles) this.roles = roles;
  }
}
