import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserModel } from './entities/user.entity';
import { Repository } from 'typeorm';
import {
  RegisterRequest,
  ResetPasswordRequest,
  UpdateUserRequest,
} from './dtos/auth.request';
import { compareHash, hashKey } from 'src/helpers/bcrypt.helper';
import { MapToUserResponse } from 'src/helpers/mapping.helper';
import { RoleTypeEnum, UserRoleModel } from './entities/user-role.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UserModel)
    private _userModelRepository: Repository<UserModel>,
    @InjectRepository(UserRoleModel)
    private _userRoleModelRepository: Repository<UserRoleModel>,
  ) {}

  async create(payload: RegisterRequest) {
    let user = new UserModel();
    user.fullname = payload.fullname;
    user.email = payload.email;

    const pwHash = await hashKey(payload.password);
    user.password = pwHash;
    user = await this._userModelRepository.save(user);

    let userRole = new UserRoleModel();
    userRole.Type = RoleTypeEnum.Customer;
    userRole.UserId = user.id;
    userRole = await this._userRoleModelRepository.save(userRole);

    return await this.getUser(user);
  }

  async getUser(curUser: UserModel) {
    let user = await this._userModelRepository.findOne({
      where: { id: curUser.id },
      relations: {
        userDevices: true,
        userRoles: true,
      },
    });
    if (!user) throw new NotFoundException('User Not Found');
    return MapToUserResponse(user);
  }

  async updateUser(curUser: UserModel, payload: UpdateUserRequest) {
    let user = await this._userModelRepository.findOneBy({
      id: curUser.id,
    });
    if (!user) throw new NotFoundException('User Not Found');

    const oldPwMatch = await compareHash(payload.oldPassword, user?.password);
    if (!oldPwMatch) throw new BadRequestException('Invalid Old Password');

    const newPwHash = await hashKey(payload.newPassword);
    user.password = newPwHash;

    user.fullname = payload.fullname;
    user = await this._userModelRepository.save(user);

    return true;
  }

  async resetPassword(curUser: UserModel, payload: ResetPasswordRequest) {
    let user = await this._userModelRepository.findOneBy({
      id: curUser.id,
    });
    if (!user) throw new NotFoundException('User Not Found');

    const oldPwMatch = await compareHash(payload.oldPassword, user?.password);
    if (!oldPwMatch) throw new BadRequestException('Invalid Old Password');

    const newPwHash = await hashKey(payload.newPassword);
    user.password = newPwHash;
    user = await this._userModelRepository.save(user);

    return true;
  }
}
