import { UserModel } from 'src/modules/auth/entities/user.entity';
import {
  LoginResponse,
  UserResponse,
} from 'src/modules/auth/dtos/auth.response';
import { UserDeviceModel } from 'src/modules/auth/entities/user-device.entity';

export function MapToUserResponse(user: UserModel) {
  let result = new UserResponse();
  result.id = user.id;
  result.fullname = user.fullname;
  result.email = user.email;
  result.isActive = user.isActive;
  result.lastActive = user.lastActive;
  result.roles = user.userRoles?.map((item) => item.Type) ?? [];
  return result;
}

export function MapToListUserResponse(users: UserModel[]) {
  let result = new Array<UserResponse>();
  result = users.map((user) => MapToUserResponse(user));
  return result;
}

export function MapToLoginResponse(
  userDevice: UserDeviceModel,
  isFirstTimeLogin: boolean = false,
) {
  let result = new LoginResponse();
  result.accessToken = userDevice.accessToken;
  result.accessTokenExpiry = userDevice.accessTokenExpiry;
  result.refreshToken = userDevice.refreshToken;
  result.refreshTokenExpiry = userDevice.refreshTokenExpiry;
  result.isFirstTimeLogin = isFirstTimeLogin;
  return result;
}
