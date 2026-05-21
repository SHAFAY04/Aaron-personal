import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { Authorized } from 'src/decorators/authorize.decorator';
import { CurrentUser } from 'src/decorators/current-user.decorator';
import {
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  UpdateUserRequest,
} from './dtos/auth.request';
import { LoginResponse, UserResponse } from './dtos/auth.response';
import { UserModel } from './entities/user.entity';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly _authService: AuthService,
    private readonly _userService: UserService,
  ) {}

  // For typeorm and db testing
  // @Post('add')
  // async Add(@Body() payload: RegisterRequest): Promise<LoginResponse> {
  //   let newUserId = await this._userService.Add(payload);
  //   return new LoginResponse();
  // }

  // @Get('get')
  // async Get(): Promise<any> {
  //   return await this._userService.Get();
  // }

  @ApiResponse({ type: LoginResponse })
  @Post('register')
  async register(@Body() payload: RegisterRequest): Promise<LoginResponse> {
    let userResponse = await this._userService.create(payload);
    return await this._authService.login(payload, userResponse.id, true);
  }

  /** 200 OK — login is not resource creation; avoids Nest’s default 201 on POST. */
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ type: LoginResponse })
  @Post('login')
  async login(@Body() payload: LoginRequest): Promise<LoginResponse> {
    return await this._authService.login(payload);
  }

  @ApiResponse({ type: UserResponse })
  @Authorized()
  @Get('get-me')
  async getMe(@CurrentUser() user: UserModel): Promise<UserResponse> {
    return await this._userService.getUser(user);
  }

  @ApiResponse({ type: Boolean })
  @Authorized()
  @Patch('update-user')
  async UpdateUser(
    @CurrentUser() user: UserModel,
    @Body() payload: UpdateUserRequest,
  ): Promise<UserResponse> {
    await this._userService.updateUser(user, payload);
    return await this._userService.getUser(user);
  }

  @ApiResponse({ type: Boolean })
  @Authorized()
  @Put('reset-password')
  async ResetPassword(
    @CurrentUser() user: UserModel,
    @Body() payload: ResetPasswordRequest,
  ): Promise<boolean> {
    return await this._userService.resetPassword(user, payload);
  }
}
