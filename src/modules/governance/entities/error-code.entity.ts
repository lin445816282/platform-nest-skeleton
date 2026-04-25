import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

@Entity('error_codes')
@Index(['code'], { unique: true })
@Index(['module'])
@Index(['severity'])
@Index(['createdAt'])
export class ErrorCode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  code: string;

  @Column({ type: 'varchar', length: 200 })
  message: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  module: string;

  @Column({ type: 'varchar', length: 20, default: 'error' })
  severity: 'debug' | 'info' | 'warning' | 'error' | 'critical';

  @Column({ type: 'varchar', length: 50, default: 'business' })
  category: 'business' | 'validation' | 'authentication' | 'authorization' | 'database' | 'network' | 'system' | 'external';

  @Column({ type: 'integer', default: 500 })
  httpStatusCode: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isRetryable: boolean;

  @Column({ type: 'integer', nullable: true })
  retryDelay: number;

  @Column({ type: 'integer', nullable: true })
  maxRetries: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    suggestedAction?: string;
    documentationUrl?: string;
    supportContact?: string;
    tags?: string[];
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  translations: Record<string, {
    message: string;
    description?: string;
    suggestedAction?: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  parameters: Array<{
    name: string;
    type: 'string' | 'number' | 'boolean' | 'object' | 'array';
    required: boolean;
    description: string;
    example: any;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  examples: Array<{
    scenario: string;
    parameters: Record<string, any>;
    expectedResponse: any;
    troubleshooting?: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  relatedErrors: Array<{
    errorCode: string;
    relationship: 'causes' | 'causedBy' | 'related' | 'alternative';
    description: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  notifications: {
    onOccurrence?: Array<{
      type: 'email' | 'slack' | 'webhook' | 'sms';
      target: string;
      threshold?: number;
      template?: string;
    }>;
    onTrend?: Array<{
      type: 'email' | 'slack' | 'webhook' | 'sms';
      target: string;
      threshold?: number;
      template?: string;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  monitoring: {
    alertThreshold?: number;
    alertWindow?: number;
    autoMitigation?: boolean;
    mitigationAction?: string;
  };

  @Column({ type: 'integer', default: 0 })
  occurrenceCount: number;

  @Column({ type: 'timestamp', nullable: true })
  firstOccurredAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastOccurredAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  occurrenceStats: {
    totalOccurrences: number;
    occurrencesByHour: Record<string, number>;
    occurrencesByDay: Record<string, number>;
    occurrencesByUser: Record<string, number>;
    occurrencesByEndpoint: Record<string, number>;
    avgResolutionTime?: number;
    resolutionRate?: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  resolution: {
    isResolved: boolean;
    resolvedAt?: Date;
    resolvedBy?: string;
    resolutionNotes?: string;
    fixVersion?: string;
    workaround?: string;
  };

  @Column({ type: 'varchar', length: 50, default: 'open' })
  status: 'open' | 'investigating' | 'resolved' | 'closed';

  @Column({ type: 'jsonb', nullable: true })
  auditLog: Array<{
    action: 'create' | 'update' | 'resolve' | 'close' | 'reopen';
    userId: string;
    timestamp: Date;
    changes?: Record<string, any>;
    notes?: string;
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