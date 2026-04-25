import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('audit_trails')
@Index(['entityType', 'entityId'])
@Index(['userId'])
@Index(['action'])
@Index(['timestamp'])
@Index(['ipAddress'])
export class AuditTrail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  entityType: string;

  @Column({ type: 'varchar', length: 100 })
  entityId: string;

  @Column({ type: 'varchar', length: 50 })
  action: 'create' | 'read' | 'update' | 'delete' | 'login' | 'logout' | 'export' | 'import' | 'approve' | 'reject';

  @Column({ type: 'varchar', length: 100, nullable: true })
  userId: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  userName: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  userEmail: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  userRole: string;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ipAddress: string;

  @Column({ type: 'text', nullable: true })
  userAgent: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  endpoint: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  httpMethod: string;

  @Column({ type: 'integer', nullable: true })
  statusCode: number;

  @Column({ type: 'jsonb', nullable: true })
  requestHeaders: Record<string, string>;

  @Column({ type: 'jsonb', nullable: true })
  requestBody: any;

  @Column({ type: 'jsonb', nullable: true })
  responseBody: any;

  @Column({ type: 'jsonb', nullable: true })
  queryParams: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  pathParams: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  oldValues: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  newValues: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  changedFields: string[];

  @Column({ type: 'text', nullable: true })
  reason: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'varchar', length: 50, default: 'info' })
  severity: 'debug' | 'info' | 'warning' | 'error' | 'critical';

  @Column({ type: 'varchar', length: 50, default: 'success' })
  outcome: 'success' | 'failure' | 'partial';

  @Column({ type: 'integer', nullable: true })
  processingTimeMs: number;

  @Column({ type: 'integer', nullable: true })
  responseSize: number;

  @Column({ type: 'integer', nullable: true })
  requestSize: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    sessionId?: string;
    correlationId?: string;
    traceId?: string;
    spanId?: string;
    parentSpanId?: string;
    serviceName?: string;
    environment?: string;
    version?: string;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  tags: string[];

  @Column({ type: 'boolean', default: false })
  isSensitive: boolean;

  @Column({ type: 'jsonb', nullable: true })
  redactedFields: string[];

  @Column({ type: 'jsonb', nullable: true })
  compliance: {
    regulation?: string;
    requirement?: string;
    evidence?: string;
    validated?: boolean;
    validatedBy?: string;
    validatedAt?: Date;
  };

  @Column({ type: 'jsonb', nullable: true })
  relatedAudits: Array<{
    auditId: string;
    relationship: 'parent' | 'child' | 'sibling' | 'related';
    description: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  notifications: {
    onCritical?: Array<{
      type: 'email' | 'slack' | 'webhook' | 'sms';
      target: string;
      template?: string;
    }>;
    onComplianceViolation?: Array<{
      type: 'email' | 'slack' | 'webhook' | 'sms';
      target: string;
      template?: string;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  analysis: {
    riskScore?: number;
    anomalyDetected?: boolean;
    anomalyType?: string;
    confidence?: number;
    recommendations?: string[];
  };

  @Column({ type: 'boolean', default: false })
  isArchived: boolean;

  @Column({ type: 'timestamp', nullable: true })
  archivedAt: Date;

  @Column({ type: 'varchar', length: 100, nullable: true })
  archivedBy: string;

  @Column({ type: 'text', nullable: true })
  archiveReason: string;

  @CreateDateColumn()
  timestamp: Date;

  @Column({ type: 'varchar', length: 100, nullable: true })
  createdBy: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  indexedEntityType: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  indexedEntityId: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  indexedUserId: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  indexedAction: string;

  @Column({ type: 'timestamp', nullable: true })
  indexedTimestamp: Date;
}