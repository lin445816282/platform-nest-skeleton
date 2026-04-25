import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request, Response } from 'express';
import { Result } from '../interfaces/result.interface';

@Injectable()
export class ResponseTransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    response.setHeader('X-Request-Id', this.generateRequestId());
    response.setHeader('X-Response-Time', Date.now().toString());

    return next.handle().pipe(
      map((data) => {
        if (data instanceof Result) {
          return data;
        }

        if (data && typeof data === 'object' && 'items' in data && 'total' in data) {
          const { items, total, page = 1, size = 20 } = data as any;
          return Result.paginated(items, total, page, size);
        }

        return Result.success(data);
      }),
    );
  }

  private generateRequestId(): string {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}