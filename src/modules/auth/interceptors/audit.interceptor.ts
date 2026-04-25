import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AUDIT_KEY, AuditOptions } from '../../../common/decorators/audit.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const auditConfig = this.reflector.get<AuditOptions>(AUDIT_KEY, context.getHandler());
    
    if (!auditConfig) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const startTime = Date.now();

    return next.handle().pipe(
      tap((data) => {
        const duration = Date.now() - startTime;
        
        const auditEvent = {
          userId: request.user?.id,
          action: auditConfig.action,
          target: auditConfig.target || context.getClass().name,
          method: request.method,
          path: request.url,
          ip: request.ip,
          userAgent: request.headers['user-agent'],
          requestBody: auditConfig.sensitive ? this.sanitizeSensitiveData(request.body) : request.body,
          responseBody: auditConfig.skipResponse ? undefined : data,
          statusCode: context.switchToHttp().getResponse().statusCode,
          duration,
          timestamp: new Date().toISOString(),
          traceId: request.headers['x-request-id'] || `audit-${Date.now()}`,
        };

        this.eventEmitter.emit('audit.record', auditEvent);
      }),
    );
  }

  private sanitizeSensitiveData(data: any): any {
    if (!data || typeof data !== 'object') {
      return data;
    }

    const sanitized = { ...data };
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'creditCard', 'ssn', 'phone'];

    sensitiveFields.forEach(field => {
      if (sanitized[field] !== undefined) {
        sanitized[field] = '***';
      }
    });

    return sanitized;
  }
}