import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: (string | string[])[]): MethodDecorator & ClassDecorator => {
  const flatRoles = roles.flat();
  return SetMetadata(ROLES_KEY, flatRoles);
};

export const Role = (role: string) => SetMetadata(ROLES_KEY, role);
