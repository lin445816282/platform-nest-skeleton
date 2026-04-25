import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  BeforeInsert,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import * as crypto from 'crypto';

@Entity('audit_logs')
@Index('idx_audit_logs_user_id', ['userId'])
@Index('idx_audit_logs_action', ['action'])
@Index('idx_audit_logs_target', ['target'])
@Index('idx_audit_logs_trace_id', ['traceId'])
@Index('idx_audit_logs_created_at', ['createdAt'])
@Index('idx_audit_logs_prev_hash', ['previousHash'])
export class AuditLog {
  @ApiProperty({ description: '瀹¤鏃ュ織ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: '鐢ㄦ埛ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string;

  @ApiProperty({ description: '鎿嶄綔绫诲瀷', example: 'user.login' })
  @Column({ length: 100 })
  action: string;

  @ApiProperty({ description: '鎿嶄綔鐩爣', example: 'users' })
  @Column({ length: 100 })
  target: string;

  @ApiProperty({ description: '鐩爣ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', nullable: true })
  @Column({ name: 'target_id', type: 'uuid', nullable: true })
  targetId: string;

  @ApiProperty({ description: '鎿嶄綔鎻忚堪', example: '鐢ㄦ埛鐧诲綍鎴愬姛' })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ description: '鎿嶄綔鍓嶆暟鎹�', type: 'jsonb', nullable: true })
  @Column({ name: 'payload_before', type: 'jsonb', nullable: true })
  payloadBefore: any;

  @ApiProperty({ description: '鎿嶄綔鍚庢暟鎹�', type: 'jsonb', nullable: true })
  @Column({ name: 'payload_after', type: 'jsonb', nullable: true })
  payloadAfter: any;

  @ApiProperty({ description: 'IP鍦板潃', example: '192.168.1.1' })
  @Column({ length: 45 })
  ip: string;

  @ApiProperty({ description: '鐢ㄦ埛浠ｇ悊', example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' })
  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  @ApiProperty({ description: '璇锋眰鏂规硶', example: 'POST' })
  @Column({ name: 'http_method', length: 10, nullable: true })
  httpMethod: string;

  @ApiProperty({ description: '璇锋眰璺緞', example: '/api/v1/auth/login' })
  @Column({ name: 'request_path', type: 'text', nullable: true })
  requestPath: string;

  @ApiProperty({ description: '璇锋眰鍙傛暟', type: 'jsonb', nullable: true })
  @Column({ name: 'request_params', type: 'jsonb', nullable: true })
  requestParams: any;

  @ApiProperty({ description: '鍝嶅簲鐘舵€佺爜', example: 200 })
  @Column({ name: 'response_status', nullable: true })
  responseStatus: number;

  @ApiProperty({ description: '鍝嶅簲鏁版嵁', type: 'jsonb', nullable: true })
  @Column({ name: 'response_data', type: 'jsonb', nullable: true })
  responseData: any;

  @ApiProperty({ description: '鎵ц鏃堕棿锛堟绉掞級', example: 150 })
  @Column({ name: 'execution_time', type: 'integer', nullable: true })
  executionTime: number;

  @ApiProperty({ description: '杩借釜ID', example: 'trace-1234567890' })
  @Column({ name: 'trace_id', length: 100 })
  traceId: string;

  @ApiProperty({ description: '浼氳瘽ID', example: 'session-1234567890', nullable: true })
  @Column({ name: 'session_id', length: 100, nullable: true })
  sessionId: string;

  @ApiProperty({ description: '璁惧鎸囩汗', example: 'web-client-v1', nullable: true })
  @Column({ name: 'device_fingerprint', length: 200, nullable: true })
  deviceFingerprint: string;

  @ApiProperty({ description: '鍦扮悊浣嶇疆', example: '涓浗-鍖椾含', nullable: true })
  @Column({ length: 100, nullable: true })
  location: string;

  @ApiProperty({ description: '椋庨櫓绛夌骇', enum: ['low', 'medium', 'high'], example: 'low' })
  @Column({
    name: 'risk_level',
    type: 'enum',
    enum: ['low', 'medium', 'high'],
    default: 'low',
  })
  riskLevel: 'low' | 'medium' | 'high';

  @ApiProperty({ description: '鏄惁鎴愬姛', example: true })
  @Column({ name: 'is_success', default: true })
  isSuccess: boolean;

  @ApiProperty({ description: '閿欒淇℃伅', type: 'text', nullable: true })
  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  @ApiProperty({ description: '閿欒鍫嗘爤', type: 'text', nullable: true })
  @Column({ name: 'error_stack', type: 'text', nullable: true })
  errorStack: string;

  @ApiProperty({ description: '鍓嶄竴鏉¤褰曠殑鍝堝笇鍊�', example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' })
  @Column({ name: 'previous_hash', length: 64 })
  previousHash: string;

  @ApiProperty({ description: '褰撳墠璁板綍鐨勫搱甯屽€�', example: 'a1b2c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890' })
  @Column({ name: 'current_hash', length: 64 })
  currentHash: string;

  @ApiProperty({ description: '鍖哄潡閾鹃珮搴�', example: 12345 })
  @Column({ name: 'block_height', type: 'bigint' })
  blockHeight: number;

  @ApiProperty({ description: '鍒涘缓鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @BeforeInsert()
  async calculateHashes() {
    const lastLog = await this.getLastAuditLog();
    
    this.blockHeight = lastLog ? lastLog.blockHeight + 1 : 1;
    
    this.previousHash = lastLog ? lastLog.currentHash : '0'.repeat(64);
    
    this.currentHash = this.calculateHash();
  }

  private async getLastAuditLog(): Promise<AuditLog | null> {
    return null;
  }

  private calculateHash(): string {
    const data = {
      id: this.id,
      userId: this.userId,
      action: this.action,
      target: this.target,
      targetId: this.targetId,
      description: this.description,
      payloadBefore: JSON.stringify(this.payloadBefore),
      payloadAfter: JSON.stringify(this.payloadAfter),
      ip: this.ip,
      userAgent: this.userAgent,
      httpMethod: this.httpMethod,
      requestPath: this.requestPath,
      requestParams: JSON.stringify(this.requestParams),
      responseStatus: this.responseStatus,
      responseData: JSON.stringify(this.responseData),
      executionTime: this.executionTime,
      traceId: this.traceId,
      sessionId: this.sessionId,
      deviceFingerprint: this.deviceFingerprint,
      location: this.location,
      riskLevel: this.riskLevel,
      isSuccess: this.isSuccess,
      errorMessage: this.errorMessage,
      errorStack: this.errorStack,
      previousHash: this.previousHash,
      blockHeight: this.blockHeight,
      createdAt: this.createdAt?.toISOString(),
    };

    const dataString = JSON.stringify(data);
    return crypto.createHash('sha256').update(dataString).digest('hex');
  }

  static verifyChain(logs: AuditLog[]): { isValid: boolean; tamperedBlocks: number[] } {
    const tamperedBlocks: number[] = [];

    for (let i = 0; i < logs.length; i++) {
      const currentLog = logs[i];
      
      const calculatedHash = currentLog.calculateHash();
      if (calculatedHash !== currentLog.currentHash) {
        tamperedBlocks.push(currentLog.blockHeight);
        continue;
      }

      if (i > 0) {
        const previousLog = logs[i - 1];
        if (currentLog.previousHash !== previousLog.currentHash) {
          tamperedBlocks.push(currentLog.blockHeight);
        }
      } else {
        if (currentLog.previousHash !== '0'.repeat(64)) {
          tamperedBlocks.push(currentLog.blockHeight);
        }
      }
    }

    return {
      isValid: tamperedBlocks.length === 0,
      tamperedBlocks,
    };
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
      'creditCard',
      'ssn',
      'phone',
      'email',
      '韬唤璇�',
      '韬唤璇佸彿',
      '鎵嬫満鍙�',
      '閭',
    ];

    const sensitivePatterns = [
      /password/i,
      /token/i,
      /secret/i,
      /key/i,
      /credit.*card/i,
      /ssn/i,
      /phone/i,
      /email/i,
      /韬唤璇�/i,
      /鎵嬫満鍙�/i,
      /閭/i,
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
      userId: this.userId,
      action: this.action,
      target: this.target,
      targetId: this.targetId,
      description: this.description,
      payloadBefore: AuditLog.sanitizeSensitiveData(this.payloadBefore),
      payloadAfter: AuditLog.sanitizeSensitiveData(this.payloadAfter),
      ip: this.ip,
      userAgent: this.userAgent,
      httpMethod: this.httpMethod,
      requestPath: this.requestPath,
      requestParams: AuditLog.sanitizeSensitiveData(this.requestParams),
      responseStatus: this.responseStatus,
      responseData: AuditLog.sanitizeSensitiveData(this.responseData),
      executionTime: this.executionTime,
      traceId: this.traceId,
      sessionId: this.sessionId,
      deviceFingerprint: this.deviceFingerprint,
      location: this.location,
      riskLevel: this.riskLevel,
      isSuccess: this.isSuccess,
      errorMessage: this.errorMessage,
      errorStack: this.errorStack,
      previousHash: this.previousHash,
      currentHash: this.currentHash,
      blockHeight: this.blockHeight,
      createdAt: this.createdAt,
    };
  }
}