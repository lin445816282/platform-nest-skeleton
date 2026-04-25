import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

export const Permissions = (...permissions: (string | string[])[]): MethodDecorator & ClassDecorator => {
  const flatPermissions = permissions.flat();
  return SetMetadata(PERMISSIONS_KEY, flatPermissions);
};
