import { SetMetadata } from '@nestjs/common';

export const AUDIT_KEY = 'audit';
export const AUDIT_ACTION_KEY = 'audit_action';

export interface AuditOptions {
  action: string;
  target?: string;
  resourceId?: string;
  details?: string;
}

export const Audit = (options?: string | AuditOptions): MethodDecorator & ClassDecorator => {
  if (typeof options === 'object') {
    SetMetadata(AUDIT_KEY, options.action || true);
    if (options.target) SetMetadata(AUDIT_ACTION_KEY, options.target);
    return SetMetadata(AUDIT_KEY, options.action || true) as any;
  }
  return SetMetadata(AUDIT_KEY, options || true);
};

export const AuditAction = (action: string) => SetMetadata(AUDIT_ACTION_KEY, action);
