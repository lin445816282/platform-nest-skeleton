import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

@Entity('health_checks')
@Index(['name'], { unique: true })
@Index(['component'])
@Index(['status'])
@Index(['createdAt'])
export class HealthCheck {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 50 })
  component: 'database' | 'redis' | 'rabbitmq' | 'elasticsearch' | 'external_api' | 'filesystem' | 'network';

  @Column({ type: 'varchar', length: 20, default: 'healthy' })
  status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';

  @Column({ type: 'integer', default: 0 })
  latency: number;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  details: {
    version?: string;
    uptime?: number;
    memoryUsage?: number;
    cpuUsage?: number;
    connections?: number;
    queueLength?: number;
    errorRate?: number;
    [key: string]: any;
  };

  @Column({ type: 'integer', default: 30000 })
  checkInterval: number;

  @Column({ type: 'integer', default: 5000 })
  timeout: number;

  @Column({ type: 'jsonb', nullable: true })
  checkConfig: {
    type: 'http' | 'tcp' | 'ping' | 'custom';
    url?: string;
    host?: string;
    port?: number;
    method?: string;
    headers?: Record<string, string>;
    body?: any;
    expectedStatus?: number;
    expectedResponse?: any;
    customScript?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  thresholds: {
    latencyWarning: number;
    latencyCritical: number;
    errorRateWarning: number;
    errorRateCritical: number;
    memoryWarning: number;
    memoryCritical: number;
    cpuWarning: number;
    cpuCritical: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  dependencies: Array<{
    healthCheckId: string;
    required: boolean;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  notifications: {
    onStatusChange?: Array<{
      type: 'email' | 'slack' | 'webhook' | 'sms';
      target: string;
      template?: string;
    }>;
    onDegraded?: Array<{
      type: 'email' | 'slack' | 'webhook' | 'sms';
      target: string;
      template?: string;
    }>;
    onUnhealthy?: Array<{
      type: 'email' | 'slack' | 'webhook' | 'sms';
      target: string;
      template?: string;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  history: Array<{
    timestamp: Date;
    status: string;
    latency: number;
    message: string;
    details: Record<string, any>;
  }>;

  @Column({ type: 'timestamp', nullable: true })
  lastCheckAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastHealthyAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastUnhealthyAt: Date;

  @Column({ type: 'integer', default: 0 })
  consecutiveFailures: number;

  @Column({ type: 'integer', default: 3 })
  maxConsecutiveFailures: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isSilenced: boolean;

  @Column({ type: 'timestamp', nullable: true })
  silencedUntil: Date;

  @Column({ type: 'text', nullable: true })
  silenceReason: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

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