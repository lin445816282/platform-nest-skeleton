import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('api_request_logs')
@Index(['apiKeyId', 'createdAt'])
@Index(['statusCode', 'createdAt'])
@Index(['endpoint', 'createdAt'])
@Index(['userId', 'createdAt'])
export class ApiRequestLog {
  @PrimaryGeneratedColumn('uuid')
  @ApiProperty({ description: '璇锋眰鏃ュ織ID' })
  id: string;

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

  @Column({ name: 'status_code', type: 'integer' })
  @ApiProperty({ description: '鐘舵€佺爜' })
  statusCode: number;

  @Column({ name: 'request_headers', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '璇锋眰澶�' })
  requestHeaders: Record<string, string>;

  @Column({ name: 'response_headers', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '鍝嶅簲澶�' })
  responseHeaders: Record<string, string>;

  @Column({ name: 'request_body', type: 'text', nullable: true })
  @ApiProperty({ description: '璇锋眰浣�' })
  requestBody: string;

  @Column({ name: 'response_body', type: 'text', nullable: true })
  @ApiProperty({ description: '鍝嶅簲浣�' })
  responseBody: string;

  @Column({ name: 'query_params', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '鏌ヨ鍙傛暟' })
  queryParams: Record<string, any>;

  @Column({ name: 'path_params', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '璺緞鍙傛暟' })
  pathParams: Record<string, any>;

  @Column({ name: 'client_ip', type: 'varchar', length: 45 })
  @ApiProperty({ description: '瀹㈡埛绔疘P' })
  clientIp: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  @ApiProperty({ description: 'User-Agent' })
  userAgent: string;

  @Column({ name: 'referer', type: 'text', nullable: true })
  @ApiProperty({ description: 'Referer' })
  referer: string;

  @Column({ name: 'request_size', type: 'integer', default: 0 })
  @ApiProperty({ description: '璇锋眰澶у皬锛堝瓧鑺傦級' })
  requestSize: number;

  @Column({ name: 'response_size', type: 'integer', default: 0 })
  @ApiProperty({ description: '鍝嶅簲澶у皬锛堝瓧鑺傦級' })
  responseSize: number;

  @Column({ name: 'processing_time_ms', type: 'integer' })
  @ApiProperty({ description: '澶勭悊鏃堕棿锛堟绉掞級' })
  processingTimeMs: number;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  @ApiProperty({ description: '閿欒淇℃伅' })
  errorMessage: string;

  @Column({ name: 'error_stack', type: 'text', nullable: true })
  @ApiProperty({ description: '閿欒鍫嗘爤' })
  errorStack: string;

  @Column({ name: 'idempotency_key', type: 'varchar', length: 64, nullable: true })
  @ApiProperty({ description: '骞傜瓑鎬ey' })
  idempotencyKey: string;

  @Column({ name: 'signature_valid', type: 'boolean', default: true })
  @ApiProperty({ description: '绛惧悕鏄惁鏈夋晥' })
  signatureValid: boolean;

  @Column({ name: 'rate_limit_hit', type: 'boolean', default: false })
  @ApiProperty({ description: '鏄惁瑙﹀彂閫熺巼闄愬埗' })
  rateLimitHit: boolean;

  @Column({ name: 'cache_hit', type: 'boolean', default: false })
  @ApiProperty({ description: '鏄惁缂撳瓨鍛戒腑' })
  cacheHit: boolean;

  @Column({ name: 'tags', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '鏍囩' })
  tags: string[];

  @CreateDateColumn({ name: 'created_at' })
  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  getFullUrl(): string {
    const baseUrl = this.endpoint;
    if (!this.queryParams || Object.keys(this.queryParams).length === 0) {
      return baseUrl;
    }

    const queryString = Object.entries(this.queryParams)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
      .join('&');

    return `${baseUrl}?${queryString}`;
  }

  getSimplifiedInfo(): {
    endpoint: string;
    method: string;
    statusCode: number;
    processingTimeMs: number;
    clientIp: string;
    timestamp: Date;
  } {
    return {
      endpoint: this.endpoint,
      method: this.method,
      statusCode: this.statusCode,
      processingTimeMs: this.processingTimeMs,
      clientIp: this.clientIp,
      timestamp: this.createdAt,
    };
  }

  isError(): boolean {
    return this.statusCode >= 400;
  }

  isSlowRequest(thresholdMs = 1000): boolean {
    return this.processingTimeMs > thresholdMs;
  }

  getAuthType(): string {
    if (this.apiKeyId) {
      return 'api_key';
    }
    if (this.requestHeaders?.authorization?.startsWith('Bearer ')) {
      return 'jwt';
    }
    if (this.requestHeaders?.authorization?.startsWith('Basic ')) {
      return 'basic';
    }
    return 'none';
  }

  sanitizeSensitiveData(): void {
    if (this.requestHeaders) {
      const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key', 'x-secret-key'];
      sensitiveHeaders.forEach(header => {
        if (this.requestHeaders[header]) {
          this.requestHeaders[header] = '***REDACTED***';
        }
      });
    }

    if (this.requestBody) {
      try {
        const body = JSON.parse(this.requestBody);
        const sensitiveFields = ['password', 'token', 'secret', 'key', 'credit_card', 'ssn'];
        
        const sanitizeObject = (obj: any): any => {
          if (typeof obj !== 'object' || obj === null) {
            return obj;
          }
          
          if (Array.isArray(obj)) {
            return obj.map(sanitizeObject);
          }
          
          const sanitized: any = {};
          for (const [key, value] of Object.entries(obj)) {
            if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
              sanitized[key] = '***REDACTED***';
            } else if (typeof value === 'object' && value !== null) {
              sanitized[key] = sanitizeObject(value);
            } else {
              sanitized[key] = value;
            }
          }
          return sanitized;
        };
        
        this.requestBody = JSON.stringify(sanitizeObject(body));
      } catch (error) {
        const sensitivePatterns = [
          /"password"\s*:\s*"[^"]*"/gi,
          /"token"\s*:\s*"[^"]*"/gi,
          /"secret"\s*:\s*"[^"]*"/gi,
          /"key"\s*:\s*"[^"]*"/gi,
        ];
        
        let sanitizedBody = this.requestBody;
        sensitivePatterns.forEach(pattern => {
          sanitizedBody = sanitizedBody.replace(pattern, (match) => {
            return match.replace(/"[^"]*"$/, '"***REDACTED***"');
          });
        });
        
        this.requestBody = sanitizedBody;
      }
    }
  }

  getPerformanceCategory(): 'fast' | 'normal' | 'slow' | 'very_slow' {
    if (this.processingTimeMs < 100) return 'fast';
    if (this.processingTimeMs < 500) return 'normal';
    if (this.processingTimeMs < 2000) return 'slow';
    return 'very_slow';
  }

  getBusinessCategory(): string {
    const endpoint = this.endpoint.toLowerCase();
    
    if (endpoint.includes('/auth/')) return 'authentication';
    if (endpoint.includes('/user/')) return 'user_management';
    if (endpoint.includes('/dashboard/')) return 'dashboard';
    if (endpoint.includes('/export/')) return 'export';
    if (endpoint.includes('/materialized-view/')) return 'materialized_view';
    if (endpoint.includes('/api/')) return 'api_management';
    if (endpoint.includes('/health')) return 'health_check';
    
    return 'other';
  }
}