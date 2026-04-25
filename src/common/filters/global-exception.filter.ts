import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Result, ErrorCode } from '../interfaces/result.interface';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = ErrorCode.INTERNAL_ERROR;
    let message = '绯荤粺鍐呴儴寮傚父';
    let details: any = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse() as any;
      
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (exceptionResponse && typeof exceptionResponse === 'object') {
        message = exceptionResponse.message || exception.message;
        details = exceptionResponse.details || exceptionResponse.error;
        
        if (exceptionResponse.code) {
          code = exceptionResponse.code;
        }
      }

      if (!exceptionResponse?.code) {
        code = this.mapStatusCodeToErrorCode(status);
      }
    } 
    else if (exception instanceof Error) {
      message = exception.message;
      this.logger.error(`鏈崟鑾风殑寮傚父: ${exception.message}`, exception.stack);
    }
    else {
      this.logger.error(`鏈煡寮傚父绫诲瀷: ${typeof exception}`, exception);
    }

    this.logError(request, exception, status);

    const result = Result.error(code, message);
    if (details) {
      (result as any).details = details;
    }

    response.status(status).json(result);
  }

  private mapStatusCodeToErrorCode(status: number): string {
    const map: Record<number, string> = {
      [HttpStatus.BAD_REQUEST]: ErrorCode.BAD_REQUEST,
      [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED,
      [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
      [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
      [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.TOO_MANY_REQUESTS,
      [HttpStatus.INTERNAL_SERVER_ERROR]: ErrorCode.INTERNAL_ERROR,
      [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
    };
    return map[status] || ErrorCode.INTERNAL_ERROR;
  }

  private logError(request: Request, exception: unknown, status: number) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      method: request.method,
      url: request.url,
      status,
      userAgent: request.headers['user-agent'],
      ip: request.ip,
      error: exception instanceof Error ? {
        name: exception.name,
        message: exception.message,
        stack: exception.stack,
      } : String(exception),
    };

    if (status >= 500) {
      this.logger.error('鏈嶅姟鍣ㄩ敊璇�', logEntry);
    } else if (status >= 400) {
      this.logger.warn('瀹㈡埛绔敊璇�', logEntry);
    } else {
      this.logger.debug('鍏朵粬閿欒', logEntry);
    }
  }
}