import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('idempotency_keys')
@Index(['key', 'createdAt'])
@Index(['apiKeyId', 'createdAt'])
@Index(['userId', 'createdAt'])
export class IdempotencyKey {
  @PrimaryGeneratedColumn('uuid')
  @ApiProperty({ description: '骞傜瓑鎬ey ID' })
  id: string;

  @Column({ name: 'key', type: 'varchar', length: 64, unique: true })
  @ApiProperty({ description: '骞傜瓑鎬ey' })
  key: string;

  @Column({ name: 'api_key_id', type: 'uuid', nullable: true })
  @ApiProperty({ description: 'API Key ID' })
  apiKeyId: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  @ApiProperty({ description: '鐢ㄦ埛ID' })
  userId: string;

  @Column({ name: 'endpoint', type: 'varchar', length: 500 })
  @ApiProperty({ description: '璇锋眰绔偣' })
  endpoint: string;

  @Column({ name: 'method', type: 'varchar', length: 10 })
  @ApiProperty({ description: 'HTTP鏂规硶' })
  method: string;

  @Column({ name: 'request_hash', type: 'varchar', length: 64 })
  @ApiProperty({ description: '璇锋眰鍝堝笇' })
  requestHash: string;

  @Column({ name: 'request_body', type: 'text', nullable: true })
  @ApiProperty({ description: '璇锋眰浣�' })
  requestBody: string;

  @Column({ name: 'response_status_code', type: 'integer', nullable: true })
  @ApiProperty({ description: '鍝嶅簲鐘舵€佺爜' })
  responseStatusCode: number;

  @Column({ name: 'response_body', type: 'text', nullable: true })
  @ApiProperty({ description: '鍝嶅簲浣�' })
  responseBody: string;

  @Column({ name: 'response_headers', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '鍝嶅簲澶�' })
  responseHeaders: Record<string, string>;

  @Column({ name: 'processing_time_ms', type: 'integer', nullable: true })
  @ApiProperty({ description: '澶勭悊鏃堕棿锛堟绉掞級' })
  processingTimeMs: number;

  @Column({ name: 'status', type: 'varchar', length: 20 })
  @ApiProperty({ description: '鐘舵€�', enum: ['pending', 'processing', 'completed', 'failed'] })
  status: 'pending' | 'processing' | 'completed' | 'failed';

  @Column({ name: 'expires_at', type: 'timestamp' })
  @ApiProperty({ description: '杩囨湡鏃堕棿' })
  expiresAt: Date;

  @Column({ name: 'retry_count', type: 'integer', default: 0 })
  @ApiProperty({ description: '閲嶈瘯娆℃暟', default: 0 })
  retryCount: number;

  @Column({ name: 'last_retry_at', type: 'timestamp', nullable: true })
  @ApiProperty({ description: '鏈€鍚庨噸璇曟椂闂�' })
  lastRetryAt: Date;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  @ApiProperty({ description: '閿欒淇℃伅' })
  errorMessage: string;

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '鍏冩暟鎹�' })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: Date;

  isExpired(): boolean {
    return new Date() > this.expiresAt;
  }

  canRetry(maxRetries = 3): boolean {
    return this.retryCount < maxRetries && !this.isExpired();
  }

  recordRetry(error?: Error): void {
    this.retryCount += 1;
    this.lastRetryAt = new Date();
    this.status = 'pending';
    
    if (error) {
      this.errorMessage = error.message;
    }
  }

  markAsProcessing(): void {
    this.status = 'processing';
    this.updatedAt = new Date();
  }

  markAsCompleted(
    statusCode: number,
    responseBody: string,
    responseHeaders: Record<string, string>,
    processingTimeMs: number,
  ): void {
    this.status = 'completed';
    this.responseStatusCode = statusCode;
    this.responseBody = responseBody;
    this.responseHeaders = responseHeaders;
    this.processingTimeMs = processingTimeMs;
    this.updatedAt = new Date();
    this.errorMessage = null;
  }

  markAsFailed(error: Error, processingTimeMs: number): void {
    this.status = 'failed';
    this.errorMessage = error.message;
    this.processingTimeMs = processingTimeMs;
    this.updatedAt = new Date();
  }

  getResponseInfo(): {
    statusCode: number;
    body: string;
    headers: Record<string, string>;
    processingTimeMs: number;
  } | null {
    if (this.status !== 'completed') {
      return null;
    }

    return {
      statusCode: this.responseStatusCode,
      body: this.responseBody,
      headers: this.responseHeaders,
      processingTimeMs: this.processingTimeMs,
    };
  }

  static calculateRequestHash(
    endpoint: string,
    method: string,
    requestBody: string,
    queryParams: Record<string, any>,
    pathParams: Record<string, any>,
  ): string {
    const data = {
      endpoint,
      method: method.toUpperCase(),
      body: requestBody || '',
      query: JSON.stringify(queryParams || {}),
      path: JSON.stringify(pathParams || {}),
    };

    const str = JSON.stringify(data);
    
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    return Math.abs(hash).toString(16);
  }

  isRequestMatch(
    endpoint: string,
    method: string,
    requestBody: string,
    queryParams: Record<string, any>,
    pathParams: Record<string, any>,
  ): boolean {
    const currentHash = IdempotencyKey.calculateRequestHash(
      endpoint,
      method,
      requestBody,
      queryParams,
      pathParams,
    );
    
    return this.requestHash === currentHash;
  }

  getTtlSeconds(): number {
    const now = new Date();
    const diffMs = this.expiresAt.getTime() - now.getTime();
    return Math.max(0, Math.floor(diffMs / 1000));
  }

  isDuplicateRequest(): boolean {
    return this.status === 'completed' || this.status === 'processing';
  }

  getCleanupPriority(): number {
    if (this.status === 'completed') {
      return 3;
    }
    
    if (this.status === 'failed') {
      return 2;
    }
    
    if (this.isExpired()) {
      return 1;
    }
    
    return 0;
  }
}