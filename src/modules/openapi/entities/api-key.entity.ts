import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Exclude } from 'class-transformer';

@Entity('api_keys')
export class ApiKey {
  @PrimaryGeneratedColumn('uuid')
  @ApiProperty({ description: 'API Key ID' })
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  @ApiProperty({ description: '鐢ㄦ埛ID' })
  userId: string;

  @Column({ name: 'name', type: 'varchar', length: 100 })
  @ApiProperty({ description: 'API Key鍚嶇О' })
  name: string;

  @Column({ name: 'key', type: 'varchar', length: 64, unique: true })
  @ApiProperty({ description: 'API Key鍊�' })
  key: string;

  @Column({ name: 'secret', type: 'varchar', length: 128 })
  @Exclude()
  secret: string;

  @Column({ name: 'permissions', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '鏉冮檺閰嶇疆' })
  permissions: {
    endpoints?: string[];
    methods?: string[];
    rateLimit?: number;
    expiresAt?: string;
  };

  @Column({ name: 'rate_limit', type: 'integer', default: 1000 })
  @ApiProperty({ description: '閫熺巼闄愬埗锛堟瘡鍒嗛挓锛�', default: 1000 })
  rateLimit: number;

  @Column({ name: 'rate_limit_window', type: 'integer', default: 60 })
  @ApiProperty({ description: '閫熺巼闄愬埗绐楀彛锛堢锛�', default: 60 })
  rateLimitWindow: number;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  @ApiProperty({ description: '杩囨湡鏃堕棿' })
  expiresAt: Date;

  @Column({ name: 'last_used_at', type: 'timestamp', nullable: true })
  @ApiProperty({ description: '鏈€鍚庝娇鐢ㄦ椂闂�' })
  lastUsedAt: Date;

  @Column({ name: 'usage_count', type: 'integer', default: 0 })
  @ApiProperty({ description: '浣跨敤娆℃暟', default: 0 })
  usageCount: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  @ApiProperty({ description: '鏄惁婵€娲�', default: true })
  isActive: boolean;

  @Column({ name: 'ip_whitelist', type: 'jsonb', nullable: true })
  @ApiProperty({ description: 'IP鐧藉悕鍗�' })
  ipWhitelist: string[];

  @Column({ name: 'user_agent_whitelist', type: 'jsonb', nullable: true })
  @ApiProperty({ description: 'User-Agent鐧藉悕鍗�' })
  userAgentWhitelist: string[];

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  @ApiProperty({ description: '鍏冩暟鎹�' })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  @Exclude()
  deletedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  validatePermissions() {
    if (this.permissions) {
      if (this.permissions.endpoints && !Array.isArray(this.permissions.endpoints)) {
        throw new Error('endpoints must be an array');
      }
      if (this.permissions.methods && !Array.isArray(this.permissions.methods)) {
        throw new Error('methods must be an array');
      }
    }
  }

  isExpired(): boolean {
    if (!this.expiresAt) {
      return false;
    }
    return new Date() > this.expiresAt;
  }

  isIpAllowed(ip: string): boolean {
    if (!this.ipWhitelist || this.ipWhitelist.length === 0) {
      return true;
    }
    return this.ipWhitelist.includes(ip);
  }

  isUserAgentAllowed(userAgent: string): boolean {
    if (!this.userAgentWhitelist || this.userAgentWhitelist.length === 0) {
      return true;
    }
    return this.userAgentWhitelist.some(pattern => 
      new RegExp(pattern).test(userAgent)
    );
  }

  hasPermission(endpoint: string, method: string): boolean {
    if (!this.permissions) {
      return true;
    }

    if (this.permissions.endpoints && this.permissions.endpoints.length > 0) {
      const endpointAllowed = this.permissions.endpoints.some(pattern =>
        new RegExp(pattern).test(endpoint)
      );
      if (!endpointAllowed) {
        return false;
      }
    }

    if (this.permissions.methods && this.permissions.methods.length > 0) {
      const methodAllowed = this.permissions.methods.includes(method.toUpperCase());
      if (!methodAllowed) {
        return false;
      }
    }

    return true;
  }

  recordUsage(ip: string, userAgent: string): void {
    this.lastUsedAt = new Date();
    this.usageCount += 1;
    
    if (!this.metadata) {
      this.metadata = {};
    }
    
    if (!this.metadata.usageHistory) {
      this.metadata.usageHistory = [];
    }
    
    this.metadata.usageHistory.push({
      timestamp: new Date().toISOString(),
      ip,
      userAgent,
    });
    
    if (this.metadata.usageHistory.length > 100) {
      this.metadata.usageHistory = this.metadata.usageHistory.slice(-100);
    }
  }
}