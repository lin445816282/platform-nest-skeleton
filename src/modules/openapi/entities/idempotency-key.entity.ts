import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  BeforeInsert,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('idempotency_keys')
@Index('idx_idempotency_keys_key', ['key'], { unique: true })
@Index('idx_idempotency_keys_api_key_id', ['apiKeyId'])
@Index('idx_idempotency_keys_created_at', ['createdAt'])
@Index('idx_idempotency_keys_expires_at', ['expiresAt'])
export class IdempotencyKey {
  @ApiProperty({ description: '骞傜瓑閿甀D', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'API Key ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @Column({ name: 'api_key_id', type: 'uuid' })
  apiKeyId: string;

  @ApiProperty({ description: '骞傜瓑閿�', example: 'idempotency_key_1234567890' })
  @Column({ length: 100, unique: true })
  key: string;

  @ApiProperty({ description: 'HTTP鏂规硶', example: 'POST' })
  @Column({ length: 10 })
  method: string;

  @ApiProperty({ description: '璇锋眰璺緞', example: '/api/v1/users' })
  @Column({ type: 'text' })
  path: string;

  @ApiProperty({ description: '璇锋眰鍙傛暟鍝堝笇', example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' })
  @Column({ name: 'params_hash', length: 64 })
  paramsHash: string;

  @ApiProperty({ description: '璇锋眰浣撳搱甯�', example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', nullable: true })
  @Column({ name: 'body_hash', length: 64, nullable: true })
  bodyHash: string;

  @ApiProperty({ description: '鍝嶅簲鐘舵€佺爜', example: 200, nullable: true })
  @Column({ name: 'response_status', nullable: true })
  responseStatus: number;

  @ApiProperty({ description: '鍝嶅簲澶�', type: 'jsonb', nullable: true })
  @Column({ name: 'response_headers', type: 'jsonb', nullable: true })
  responseHeaders: Record<string, string>;

  @ApiProperty({ description: '鍝嶅簲浣�', type: 'jsonb', nullable: true })
  @Column({ name: 'response_body', type: 'jsonb', nullable: true })
  responseBody: any;

  @ApiProperty({ description: '鍝嶅簲浣撶被鍨�', example: 'application/json', nullable: true })
  @Column({ name: 'response_content_type', length: 100, nullable: true })
  responseContentType: string;

  @ApiProperty({ description: '澶勭悊鐘舵€�', enum: ['pending', 'processing', 'completed', 'failed'], example: 'pending' })
  @Column({
    type: 'enum',
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
  })
  status: 'pending' | 'processing' | 'completed' | 'failed';

  @ApiProperty({ description: '澶勭悊寮€濮嬫椂闂�', nullable: true })
  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date;

  @ApiProperty({ description: '澶勭悊瀹屾垚鏃堕棿', nullable: true })
  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date;

  @ApiProperty({ description: '閿欒淇℃伅', type: 'text', nullable: true })
  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  @ApiProperty({ description: '閿欒鍫嗘爤', type: 'text', nullable: true })
  @Column({ name: 'error_stack', type: 'text', nullable: true })
  errorStack: string;

  @ApiProperty({ description: '閲嶈瘯娆℃暟', example: 0 })
  @Column({ name: 'retry_count', default: 0 })
  retryCount: number;

  @ApiProperty({ description: '鏈€澶ч噸璇曟鏁�', example: 3 })
  @Column({ name: 'max_retries', default: 3 })
  maxRetries: number;

  @ApiProperty({ description: '涓嬫閲嶈瘯鏃堕棿', nullable: true })
  @Column({ name: 'next_retry_at', type: 'timestamptz', nullable: true })
  nextRetryAt: Date;

  @ApiProperty({ description: '杩囨湡鏃堕棿', example: '2024-01-01T01:00:00.000Z' })
  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @ApiProperty({ description: '鍒涘缓鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @BeforeInsert()
  setDefaultExpiresAt() {
    if (!this.expiresAt) {
      const expires = new Date();
      expires.setHours(expires.getHours() + 24);
      this.expiresAt = expires;
    }
  }

  isExpired(): boolean {
    return new Date() > this.expiresAt;
  }

  canRetry(): boolean {
    return this.status === 'failed' && 
           this.retryCount < this.maxRetries && 
           (!this.nextRetryAt || new Date() >= this.nextRetryAt);
  }

  canProcess(): boolean {
    return this.status === 'pending' && !this.isExpired();
  }

  startProcessing(): void {
    this.status = 'processing';
    this.startedAt = new Date();
  }

  completeProcessing(
    statusCode: number,
    headers: Record<string, string>,
    body: any,
    contentType: string,
  ): void {
    this.status = 'completed';
    this.completedAt = new Date();
    this.responseStatus = statusCode;
    this.responseHeaders = headers;
    this.responseBody = body;
    this.responseContentType = contentType;
    this.errorMessage = null;
    this.errorStack = null;
  }

  failProcessing(error: Error): void {
    this.status = 'failed';
    this.completedAt = new Date();
    this.errorMessage = error.message;
    this.errorStack = error.stack;
    
    if (this.retryCount < this.maxRetries) {
      this.retryCount++;
      const delayMinutes = Math.pow(2, this.retryCount);
      const nextRetry = new Date();
      nextRetry.setMinutes(nextRetry.getMinutes() + delayMinutes);
      this.nextRetryAt = nextRetry;
    }
  }

  static generateRequestHash(method: string, path: string, params?: any, body?: any): string {
    const crypto = require('crypto');
    const data = JSON.stringify({
      method: method.toUpperCase(),
      path,
      params,
      body,
    });
    
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  toResponseDto(): any {
    return {
      id: this.id,
      apiKeyId: this.apiKeyId,
      key: this.key,
      method: this.method,
      path: this.path,
      status: this.status,
      responseStatus: this.responseStatus,
      responseContentType: this.responseContentType,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      errorMessage: this.errorMessage,
      retryCount: this.retryCount,
      maxRetries: this.maxRetries,
      nextRetryAt: this.nextRetryAt,
      expiresAt: this.expiresAt,
      isExpired: this.isExpired(),
      canRetry: this.canRetry(),
      canProcess: this.canProcess(),
      createdAt: this.createdAt,
    };
  }

  getCacheKey(): string {
    return `idempotency:${this.apiKeyId}:${this.key}`;
  }

  getCachedResponse(): { status: number; headers: Record<string, string>; body: any; contentType: string } | null {
    if (this.status !== 'completed' || this.isExpired()) {
      return null;
    }

    return {
      status: this.responseStatus,
      headers: this.responseHeaders || {},
      body: this.responseBody,
      contentType: this.responseContentType,
    };
  }
}