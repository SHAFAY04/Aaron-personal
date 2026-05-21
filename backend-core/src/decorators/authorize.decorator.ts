import { SetMetadata, applyDecorators } from '@nestjs/common';
import { ApiSecurity } from '@nestjs/swagger';
import {
  AUTHORIZATION_HEADER_KEY,
  LINK_CURRENT_USER,
  ROLES,
} from 'src/constants/api-header.constant';
import { RoleTypeEnum } from 'src/modules/auth/entities/user-role.entity';

export const Authorized = (
  roleOrRoles?: RoleTypeEnum | Array<RoleTypeEnum>,
  allowPublic?: boolean,
) => {
  let authorizedRoles: RoleTypeEnum[] = [];
  if (roleOrRoles)
    authorizedRoles = Array.isArray(roleOrRoles) ? roleOrRoles : [roleOrRoles];
  return applyDecorators(
    SetMetadata(ROLES, authorizedRoles),
    !allowPublic
      ? SetMetadata(AUTHORIZATION_HEADER_KEY, true)
      : SetMetadata(LINK_CURRENT_USER, true),
    ApiSecurity(AUTHORIZATION_HEADER_KEY),
  );
};
