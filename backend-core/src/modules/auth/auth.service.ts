import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserModel } from './entities/user.entity';
import { UserDeviceModel } from './entities/user-device.entity';
import { UserRoleModel } from './entities/user-role.entity';
import { v4 as uuidv4 } from 'uuid';
import momentTz from 'moment-timezone';
import { compareHash } from 'src/helpers/bcrypt.helper';
import { AuthDto, LoginResponse } from './dtos/auth.response';
import { LoginRequest } from './dtos/auth.request';
import { MapToLoginResponse } from 'src/helpers/mapping.helper';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserModel)
    private _userModelRepository: Repository<UserModel>,
    @InjectRepository(UserDeviceModel)
    private _userDeviceModelRepository: Repository<UserDeviceModel>,
    @InjectRepository(UserRoleModel)
    private _userRoleModelRepository: Repository<UserRoleModel>,
  ) {}

  async login(
    payload: LoginRequest,
    userId?: number,
    isFirstTimeLogin: boolean = false,
  ): Promise<LoginResponse> {
    if (!isFirstTimeLogin) {
      let findUser = await this._userModelRepository.findOneBy({
        email: payload.email,
      });
      if (!findUser) throw new BadRequestException('Invalid Credentials');

      let isPasswordMatched = await compareHash(
        payload.password,
        findUser.password,
      );
      if (!isPasswordMatched)
        throw new BadRequestException('Invalid Credentials');

      userId = findUser.id;
    }

    const userDevice = await this.genTokens(userId!);
    return MapToLoginResponse(userDevice, isFirstTimeLogin);
  }

  async genTokens(userId: number) {
    let newUserDevice = new UserDeviceModel();
    newUserDevice.userId = userId;
    newUserDevice.accessTokenExpiry = momentTz().add(7, 'day').toDate();
    newUserDevice.accessToken = uuidv4();
    newUserDevice.refreshTokenExpiry = momentTz().add(1, 'month').toDate();
    newUserDevice.refreshToken = uuidv4();
    newUserDevice = await this._userDeviceModelRepository.save(newUserDevice);
    return newUserDevice;
  }

  // async genRefreshToken(userId: number): Promise<string> {
  //   let newUserDevice = new UserDeviceModel();
  //   newUserDevice.UserId = userId;
  //   newUserDevice.RefreshTokenExpiry = momentTz().add(7, 'd').toDate();
  //   newUserDevice.RefreshToken = uuidv4();
  //   newUserDevice = await this._userDeviceModelRepository.save(newUserDevice);

  //   return newUserDevice.AccessToken;
  // }

  async getSessionByAccessToken(accesstoken: string) {
    const findUserDevice = await this._userDeviceModelRepository.findOneBy({
      accessToken: accesstoken,
    });
    const curDate = new Date();

    if (findUserDevice == null || findUserDevice.accessTokenExpiry < curDate) {
      return null;
    }

    const user = await this._userModelRepository.findOne({
      where: { id: findUserDevice.userId },
      relations: {
        // UserDevices: true,
        userRoles: true,
      },
    });
    if (!user) throw new NotFoundException('User Not Found');

    let result = new AuthDto(
      user.id,
      user,
      user.userRoles.map((item) => item.Type),
    );
    return result;
  }
}
