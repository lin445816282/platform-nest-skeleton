import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

@Entity('feature_flags')
@Index(['name'], { unique: true })
@Index(['isActive'])
@Index(['createdAt'])
export class FeatureFlag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'boolean', default: false })
  isEnabled: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'jsonb', nullable: true })
  rolloutConfig: {
    percentage?: number;
    userIds?: string[];
    ipWhitelist?: string[];
    userAgentWhitelist?: string[];
    environment?: string[];
    customRules?: Array<{
      field: string;
      operator: 'equals' | 'contains' | 'startsWith' | 'endsWith' | 'regex';
      value: any;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'timestamp', nullable: true })
  enabledAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  disabledAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  scheduledEnableAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  scheduledDisableAt: Date;

  @Column({ type: 'varchar', length: 50, default: 'manual' })
  enablementType: 'manual' | 'scheduled' | 'percentage' | 'custom';

  @Column({ type: 'integer', default: 0 })
  usageCount: number;

  @Column({ type: 'timestamp', nullable: true })
  lastUsedAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  usageStats: {
    totalRequests: number;
    successRequests: number;
    failedRequests: number;
    avgResponseTime: number;
    lastError?: string;
    lastErrorAt?: Date;
  };

  @Column({ type: 'varchar', length: 50, default: 'stable' })
  stability: 'experimental' | 'beta' | 'stable' | 'deprecated';

  @Column({ type: 'varchar', length: 50, default: 'low' })
  impactLevel: 'low' | 'medium' | 'high' | 'critical';

  @Column({ type: 'jsonb', nullable: true })
  dependencies: Array<{
    featureFlagId: string;
    required: boolean;
    condition: 'enabled' | 'disabled';
  }>;

  @Column({ type: 'jsonb', nullable: true })
  notifications: {
    onEnable?: Array<{
      type: 'email' | 'slack' | 'webhook';
      target: string;
      template?: string;
    }>;
    onDisable?: Array<{
      type: 'email' | 'slack' | 'webhook';
      target: string;
      template?: string;
    }>;
    onError?: Array<{
      type: 'email' | 'slack' | 'webhook';
      target: string;
      template?: string;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  auditLog: Array<{
    action: 'create' | 'enable' | 'disable' | 'update' | 'delete';
    userId: string;
    timestamp: Date;
    changes?: Record<string, any>;
    reason?: string;
  }>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  @Column({ type: 'varchar', length: 100, nullable: true })
  createdBy: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  updatedBy: string;
}