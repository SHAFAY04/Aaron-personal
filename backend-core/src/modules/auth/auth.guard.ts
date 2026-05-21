import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from './auth.service';
import {
  AUTHORIZATION_HEADER_KEY,
  ROLES,
} from 'src/constants/api-header.constant';
import { AuthDto } from './dtos/auth.response';
import { RoleTypeEnum } from './entities/user-role.entity';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private _reflector: Reflector,
    private readonly _authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const requiredAuthorization = this._reflector.getAllAndOverride<boolean>(
      AUTHORIZATION_HEADER_KEY,
      [context.getHandler(), context.getClass()],
    );
    const roles =
      this._reflector.getAllAndOverride<RoleTypeEnum[]>(ROLES, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    if (requiredAuthorization) {
      const bearerToken = request.headers[AUTHORIZATION_HEADER_KEY];
      if (!bearerToken) {
        throw new UnauthorizedException('Unauthorized Error');
      }

      const token = bearerToken.replace('Bearer ', '');

      // jwt implementation
      // let decodedToken: any = VerifyJwtRs256Token(token);
      // if (
      //   !decodedToken ||
      //   (decodedToken && !decodedToken.User) ||
      //   (roles.length && !roles.includes(decodedToken.User.Type))
      // ) {
      //   throw new UnAuthorizedException(MessageTemplates.UnauthorizedError);
      // }
      // request.user = decodedToken.User;

      // redis/db implementation
      let auth = await this._authService.getSessionByAccessToken(token);
      if (
        !auth ||
        (auth && !auth.user) ||
        (roles.length && !roles.some((r) => auth.roles.includes(r)))
      ) {
        throw new UnauthorizedException('Unauthorized Error');
      }
      request.user = auth.user;
    }

    return true;
  }
}
