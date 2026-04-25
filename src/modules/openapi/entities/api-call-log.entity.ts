import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  BeforeInsert,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Exclude } from 'class-transformer';

@Entity('api_call_logs')
@Index('idx_api_call_logs_api_key_id', ['apiKeyId'])
@Index('idx_api_call_logs_status', ['status'])
@Index('idx_api_call_logs_created_at', ['createdAt'])
@Index('idx_api_call_logs_method_path', ['method', 'path'])
@Index('idx_api_call_logs_ip', ['ip'])
@Index('idx_api_call_logs_user_agent', ['userAgent'])
export class ApiCallLog {
  @ApiProperty({ description: '璋冪敤鏃ュ織ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'API Key ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @Column({ name: 'api_key_id', type: 'uuid' })
  apiKeyId: string;

  @ApiProperty({ description: '骞傜瓑閿甀D', nullable: true })
  @Column({ name: 'idempotency_key_id', type: 'uuid', nullable: true })
  idempotencyKeyId: string;

  @ApiProperty({ description: '璇锋眰ID', example: 'req_1234567890' })
  @Column({ name: 'request_id', length: 100 })
  requestId: string;

  @ApiProperty({ description: 'HTTP鏂规硶', example: 'POST' })
  @Column({ length: 10 })
  method: string;

  @ApiProperty({ description: '璇锋眰璺緞', example: '/api/v1/users' })
  @Column({ type: 'text' })
  path: string;

  @ApiProperty({ description: '鏌ヨ鍙傛暟', type: 'jsonb', nullable: true })
  @Column({ name: 'query_params', type: 'jsonb', nullable: true })
  queryParams: any;

  @ApiProperty({ description: '璇锋眰澶�', type: 'jsonb' })
  @Column({ name: 'request_headers', type: 'jsonb' })
  requestHeaders: Record<string, string>;

  @ApiProperty({ description: '璇锋眰浣�', type: 'jsonb', nullable: true })
  @Column({ name: 'request_body', type: 'jsonb', nullable: true })
  requestBody: any;

  @ApiProperty({ description: '璇锋眰浣撳ぇ灏忥紙瀛楄妭锛�', example: 1024 })
  @Column({ name: 'request_size', default: 0 })
  requestSize: number;

  @ApiProperty({ description: 'IP鍦板潃', example: '192.168.1.1' })
  @Column({ length: 45 })
  ip: string;

  @ApiProperty({ description: '鐢ㄦ埛浠ｇ悊', example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' })
  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  @ApiProperty({ description: '鍦扮悊浣嶇疆', example: '涓浗-鍖椾含', nullable: true })
  @Column({ length: 100, nullable: true })
  location: string;

  @ApiProperty({ description: '鍝嶅簲鐘舵€佺爜', example: 200 })
  @Column({ name: 'response_status' })
  responseStatus: number;

  @ApiProperty({ description: '鍝嶅簲澶�', type: 'jsonb' })
  @Column({ name: 'response_headers', type: 'jsonb' })
  responseHeaders: Record<string, string>;

  @ApiProperty({ description: '鍝嶅簲浣�', type: 'jsonb', nullable: true })
  @Column({ name: 'response_body', type: 'jsonb', nullable: true })
  responseBody: any;

  @ApiProperty({ description: '鍝嶅簲浣撳ぇ灏忥紙瀛楄妭锛�', example: 2048 })
  @Column({ name: 'response_size', default: 0 })
  responseSize: number;

  @ApiProperty({ description: '鍝嶅簲鍐呭绫诲瀷', example: 'application/json' })
  @Column({ name: 'response_content_type', length: 100 })
  responseContentType: string;

  @ApiProperty({ description: '澶勭悊鐘舵€�', enum: ['success', 'error', 'rate_limited', 'invalid_auth', 'quota_exceeded'], example: 'success' })
  @Column({
    type: 'enum',
    enum: ['success', 'error', 'rate_limited', 'invalid_auth', 'quota_exceeded'],
    default: 'success',
  })
  status: 'success' | 'error' | 'rate_limited' | 'invalid_auth' | 'quota_exceeded';

  @ApiProperty({ description: '閿欒绫诲瀷', nullable: true })
  @Column({ name: 'error_type', length: 100, nullable: true })
  errorType: string;

  @ApiProperty({ description: '閿欒浠ｇ爜', nullable: true })
  @Column({ name: 'error_code', length: 100, nullable: true })
  errorCode: string;

  @ApiProperty({ description: '閿欒淇℃伅', type: 'text', nullable: true })
  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  @ApiProperty({ description: '閿欒鍫嗘爤', type: 'text', nullable: true })
  @Exclude()
  @Column({ name: 'error_stack', type: 'text', nullable: true })
  errorStack: string;

  @ApiProperty({ description: '鎵ц鏃堕棿锛堟绉掞級', example: 150 })
  @Column({ name: 'execution_time', type: 'integer' })
  executionTime: number;

  @ApiProperty({ description: '鏈嶅姟鍣ㄥ悕绉�', example: 'api-server-01' })
  @Column({ name: 'server_name', length: 100 })
  serverName: string;

  @ApiProperty({ description: 'API鐗堟湰', example: 'v1' })
  @Column({ name: 'api_version', length: 10 })
  apiVersion: string;

  @ApiProperty({ description: '鐜', enum: ['development', 'staging', 'production', 'sandbox'], example: 'production' })
  @Column({
    type: 'enum',
    enum: ['development', 'staging', 'production', 'sandbox'],
    default: 'production',
  })
  environment: 'development' | 'staging' | 'production' | 'sandbox';

  @ApiProperty({ description: '鏄惁缂撳瓨鍛戒腑', example: false })
  @Column({ name: 'cache_hit', default: false })
  cacheHit: boolean;

  @ApiProperty({ description: '鏄惁骞傜瓑璇锋眰', example: false })
  @Column({ name: 'is_idempotent', default: false })
  isIdempotent: boolean;

  @ApiProperty({ description: '鏄惁閲嶈瘯璇锋眰', example: false })
  @Column({ name: 'is_retry', default: false })
  isRetry: boolean;

  @ApiProperty({ description: '閲嶈瘯娆℃暟', example: 0 })
  @Column({ name: 'retry_count', default: 0 })
  retryCount: number;

  @ApiProperty({ description: '杩借釜ID', example: 'trace-1234567890' })
  @Column({ name: 'trace_id', length: 100 })
  traceId: string;

  @ApiProperty({ description: '鐖惰拷韪狪D', nullable: true })
  @Column({ name: 'parent_trace_id', length: 100, nullable: true })
  parentTraceId: string;

  @ApiProperty({ description: 'Span ID', example: 'span-1234567890' })
  @Column({ name: 'span_id', length: 100 })
  spanId: string;

  @ApiProperty({ description: '鍒涘缓鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @BeforeInsert()
  setDefaultValues() {
    if (!this.serverName) {
      this.serverName = process.env.SERVER_NAME || 'unknown';
    }

    if (!this.apiVersion) {
      this.apiVersion = 'v1';
    }

    if (!this.environment) {
      this.environment = process.env.NODE_ENV as any || 'development';
    }

    if (!this.traceId) {
      this.traceId = `trace-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    if (!this.spanId) {
      this.spanId = `span-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
  }

  static sanitizeSensitiveData(data: any): any {
    if (!data || typeof data !== 'object') {
      return data;
    }

    const sanitized = { ...data };
    const sensitiveFields = [
      'password',
      'token',
      'secret',
      'key',
      'authorization',
      'cookie',
      'creditCard',
      'ssn',
      'phone',
      'email',
    ];

    const sensitivePatterns = [
      /password/i,
      /token/i,
      /secret/i,
      /key/i,
      /authorization/i,
      /cookie/i,
      /credit.*card/i,
      /ssn/i,
      /phone/i,
      /email/i,
    ];

    sensitiveFields.forEach(field => {
      if (sanitized[field] !== undefined) {
        sanitized[field] = '***';
      }
    });

    Object.keys(sanitized).forEach(key => {
      const isSensitive = sensitivePatterns.some(pattern => pattern.test(key));
      
      if (isSensitive && sanitized[key] !== undefined) {
        sanitized[key] = '***';
      } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.sanitizeSensitiveData(sanitized[key]);
      }
    });

    return sanitized;
  }

  toResponseDto(): any {
    return {
      id: this.id,
      apiKeyId: this.apiKeyId,
      idempotencyKeyId: this.idempotencyKeyId,
      requestId: this.requestId,
      method: this.method,
      path: this.path,
      queryParams: ApiCallLog.sanitizeSensitiveData(this.queryParams),
      requestHeaders: ApiCallLog.sanitizeSensitiveData(this.requestHeaders),
      requestBody: ApiCallLog.sanitizeSensitiveData(this.requestBody),
      requestSize: this.requestSize,
      ip: this.ip,
      userAgent: this.userAgent,
      location: this.location,
      responseStatus: this.responseStatus,
      responseHeaders: ApiCallLog.sanitizeSensitiveData(this.responseHeaders),
      responseBody: ApiCallLog.sanitizeSensitiveData(this.responseBody),
      responseSize: this.responseSize,
      responseContentType: this.responseContentType,
      status: this.status,
      errorType: this.errorType,
      errorCode: this.errorCode,
      errorMessage: this.errorMessage,
      executionTime: this.executionTime,
      serverName: this.serverName,
      apiVersion: this.apiVersion,
      environment: this.environment,
      cacheHit: this.cacheHit,
      isIdempotent: this.isIdempotent,
      isRetry: this.isRetry,
      retryCount: this.retryCount,
      traceId: this.traceId,
      parentTraceId: this.parentTraceId,
      spanId: this.spanId,
      createdAt: this.createdAt,
    };
  }

  getPerformanceMetrics(): any {
    return {
      executionTime: this.executionTime,
      requestSize: this.requestSize,
      responseSize: this.responseSize,
      totalSize: this.requestSize + this.responseSize,
      cacheHit: this.cacheHit,
      status: this.status,
      isSuccess: this.status === 'success',
    };
  }

  getErrorDetails(): any {
    if (this.status === 'success') {
      return null;
    }

    return {
      errorType: this.errorType,
      errorCode: this.errorCode,
      errorMessage: this.errorMessage,
      isRetry: this.isRetry,
      retryCount: this.retryCount,
    };
  }

  getTraceInfo(): any {
    return {
      traceId: this.traceId,
      parentTraceId: this.parentTraceId,
      spanId: this.spanId,
      serverName: this.serverName,
      environment: this.environment,
      apiVersion: this.apiVersion,
    };
  }

  getCacheKey(): string {
    return `api_call:${this.apiKeyId}:${this.requestId}`;
  }

  isSlowRequest(thresholdMs: number = 1000): boolean {
    return this.executionTime > thresholdMs;
  }

  isErrorRequest(): boolean {
    return this.status !== 'success' || this.responseStatus >= 400;
  }

  isClientError(): boolean {
    return this.responseStatus >= 400 && this.responseStatus < 500;
  }

  isServerError(): boolean {
    return this.responseStatus >= 500;
  }
}