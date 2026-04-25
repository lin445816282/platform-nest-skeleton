import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

@Entity('configurations')
@Index(['key', 'environment'], { unique: true })
@Index(['namespace'])
@Index(['isActive'])
@Index(['createdAt'])
export class Configuration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  key: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text' })
  value: string;

  @Column({ type: 'varchar', length: 50, default: 'string' })
  valueType: 'string' | 'number' | 'boolean' | 'json' | 'array' | 'object';

  @Column({ type: 'varchar', length: 50, default: 'production' })
  environment: 'development' | 'staging' | 'production' | 'test';

  @Column({ type: 'varchar', length: 100, default: 'default' })
  namespace: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isEncrypted: boolean;

  @Column({ type: 'boolean', default: false })
  isSensitive: boolean;

  @Column({ type: 'jsonb', nullable: true })
  validationRules: {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    minValue?: number;
    maxValue?: number;
    pattern?: string;
    allowedValues?: any[];
    customValidator?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    defaultValue?: any;
    example?: any;
    unit?: string;
    category?: string;
    tags?: string[];
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  dependencies: Array<{
    configurationKey: string;
    requiredValue?: any;
    condition: 'equals' | 'notEquals' | 'exists' | 'notExists';
  }>;

  @Column({ type: 'jsonb', nullable: true })
  changeHistory: Array<{
    timestamp: Date;
    oldValue: string;
    newValue: string;
    changedBy: string;
    reason?: string;
    rollbackPossible: boolean;
  }>;

  @Column({ type: 'timestamp', nullable: true })
  effectiveFrom: Date;

  @Column({ type: 'timestamp', nullable: true })
  effectiveUntil: Date;

  @Column({ type: 'varchar', length: 50, default: 'immediate' })
  rolloutStrategy: 'immediate' | 'gradual' | 'scheduled';

  @Column({ type: 'jsonb', nullable: true })
  rolloutConfig: {
    percentage?: number;
    userIds?: string[];
    environmentWhitelist?: string[];
    customRules?: Array<{
      field: string;
      operator: string;
      value: any;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  notifications: {
    onChange?: Array<{
      type: 'email' | 'slack' | 'webhook';
      target: string;
      template?: string;
    }>;
    onValidationError?: Array<{
      type: 'email' | 'slack' | 'webhook';
      target: string;
      template?: string;
    }>;
  };

  @Column({ type: 'integer', default: 0 })
  usageCount: number;

  @Column({ type: 'timestamp', nullable: true })
  lastUsedAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  usageStats: {
    totalAccesses: number;
    lastAccessedBy?: string;
    lastAccessedAt?: Date;
    errorCount: number;
    lastError?: string;
    lastErrorAt?: Date;
  };

  @Column({ type: 'varchar', length: 50, default: 'low' })
  impactLevel: 'low' | 'medium' | 'high' | 'critical';

  @Column({ type: 'boolean', default: false })
  requiresRestart: boolean;

  @Column({ type: 'boolean', default: false })
  requiresRevalidation: boolean;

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