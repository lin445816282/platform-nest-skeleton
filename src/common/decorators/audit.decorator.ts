import { SetMetadata } from '@nestjs/common';

export const AUDIT_KEY = 'audit_config';

export interface AuditOptions {
  action: string;
  target?: string;
  description?: string;
  sensitive?: boolean;
  skipResponse?: boolean;
}

export const Audit = (options: AuditOptions | string) => {
  const auditConfig: AuditOptions = typeof options === 'string' 
    ? { action: options }
    : options;

  return SetMetadata(AUDIT_KEY, auditConfig);
};

import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);

export const Permissions = (...permissions: string[]) => SetMetadata('permissions', permissions);

export const Public = () => SetMetadata('isPublic', true);

export const RateLimit = (limit: number, ttl: number) => 
  SetMetadata('rateLimit', { limit, ttl });

export const Idempotent = (ttl = 3600) => SetMetadata('idempotent', ttl);