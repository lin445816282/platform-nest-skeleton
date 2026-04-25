import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const startTime = Date.now();

    if (this.shouldSkipLogging(request)) {
      return next.handle();
    }

    const { method, url, ip, headers } = request;
    const userAgent = headers['user-agent'] || '';
    const requestId = this.generateRequestId();

    this.logger.log({
      type: 'request_start',
      requestId,
      method,
      url,
      ip,
      userAgent,
      timestamp: new Date().toISOString(),
    });

    return next.handle().pipe(
      tap({
        next: (data) => {
          const duration = Date.now() - startTime;
          const statusCode = response.statusCode;

          this.logger.log({
            type: 'request_complete',
            requestId,
            method,
            url,
            ip,
            statusCode,
            duration,
            timestamp: new Date().toISOString(),
            success: true,
          });
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          const statusCode = error.status || 500;

          this.logger.error({
            type: 'request_error',
            requestId,
            method,
            url,
            ip,
            statusCode,
            duration,
            timestamp: new Date().toISOString(),
            error: {
              name: error.name,
              message: error.message,
              stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
            },
          });
        },
      }),
    );
  }

  private shouldSkipLogging(request: Request): boolean {
    const skipPaths = ['/health', '/metrics', '/favicon.ico'];
    return skipPaths.some(path => request.url.startsWith(path));
  }

  private generateRequestId(): string {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}