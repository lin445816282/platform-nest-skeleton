import { ApiProperty } from '@nestjs/swagger';

export class Result<T = any> {
  @ApiProperty({ description: '鐘舵€佺爜', example: '00000' })
  code: string;

  @ApiProperty({ description: '娑堟伅', example: '鎴愬姛' })
  message: string;

  @ApiProperty({ description: '鏁版嵁', required: false })
  data?: T;

  @ApiProperty({ description: '杩借釜ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  traceId: string;

  @ApiProperty({ description: '鏃堕棿鎴�', example: '2024-01-01T00:00:00.000Z' })
  timestamp: string;

  constructor(partial: Partial<Result<T>>) {
    Object.assign(this, partial);
    this.timestamp = new Date().toISOString();
  }

  static success<T>(data?: T, message = '鎴愬姛'): Result<T> {
    return new Result<T>({
      code: '00000',
      message,
      data,
      traceId: this.getTraceId(),
    });
  }

  static error(code: string, message: string): Result {
    return new Result({
      code,
      message,
      traceId: this.getTraceId(),
    });
  }

  static paginated<T>(items: T[], total: number, page: number, size: number): Result<PaginatedResult<T>> {
    return Result.success({
      items,
      total,
      page,
      size,
      pages: Math.ceil(total / size),
    });
  }

  private static getTraceId(): string {
    return 'trace-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }
}

export class PaginatedResult<T> {
  @ApiProperty({ description: '鏁版嵁鍒楄〃' })
  items: T[];

  @ApiProperty({ description: '鎬昏褰曟暟', example: 100 })
  total: number;

  @ApiProperty({ description: '褰撳墠椤电爜', example: 1 })
  page: number;

  @ApiProperty({ description: '姣忛〉澶у皬', example: 20 })
  size: number;

  @ApiProperty({ description: '鎬婚〉鏁�', example: 5 })
  pages: number;
}

export class ErrorCode {
  static readonly SUCCESS = '00000';
  static readonly BAD_REQUEST = 'AUTH.00400';
  static readonly UNAUTHORIZED = 'AUTH.00401';
  static readonly FORBIDDEN = 'AUTH.00403';
  static readonly NOT_FOUND = 'AUTH.00404';
  static readonly TOO_MANY_REQUESTS = 'AUTH.00429';
  static readonly INTERNAL_ERROR = 'SYS.00500';
  static readonly SERVICE_UNAVAILABLE = 'SYS.00503';

  static getMessage(code: string): string {
    const messages: Record<string, string> = {
      [ErrorCode.SUCCESS]: '鎴愬姛',
      [ErrorCode.BAD_REQUEST]: '璇锋眰鍙傛暟閿欒',
      [ErrorCode.UNAUTHORIZED]: '鏈巿鏉冩垨Token杩囨湡',
      [ErrorCode.FORBIDDEN]: '鏉冮檺涓嶈冻',
      [ErrorCode.NOT_FOUND]: '璧勬簮涓嶅瓨鍦�',
      [ErrorCode.TOO_MANY_REQUESTS]: '璇锋眰杩囦簬棰戠箒',
      [ErrorCode.INTERNAL_ERROR]: '绯荤粺鍐呴儴寮傚父',
      [ErrorCode.SERVICE_UNAVAILABLE]: '鏈嶅姟鏆傛椂涓嶅彲鐢�',
    };
    return messages[code] || '鏈煡閿欒';
  }
}