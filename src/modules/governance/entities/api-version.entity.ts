import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

@Entity('api_versions')
@Index(['version'], { unique: true })
@Index(['status'])
@Index(['releaseDate'])
@Index(['createdAt'])
export class ApiVersion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20 })
  version: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 20, default: 'stable' })
  status: 'draft' | 'beta' | 'stable' | 'deprecated' | 'retired';

  @Column({ type: 'timestamp', nullable: true })
  releaseDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  deprecationDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  retirementDate: Date;

  @Column({ type: 'jsonb', nullable: true })
  changelog: Array<{
    version: string;
    date: Date;
    type: 'added' | 'changed' | 'deprecated' | 'removed' | 'fixed' | 'security';
    description: string;
    breakingChange: boolean;
    affectedEndpoints?: string[];
  }>;

  @Column({ type: 'jsonb', nullable: true })
  endpoints: Array<{
    path: string;
    method: string;
    summary: string;
    description?: string;
    deprecated: boolean;
    deprecatedSince?: string;
    removedIn?: string;
    alternatives?: string[];
    parameters?: Array<{
      name: string;
      type: string;
      required: boolean;
      description?: string;
    }>;
    responses?: Array<{
      statusCode: number;
      description: string;
      schema?: any;
    }>;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  breakingChanges: Array<{
    type: 'endpoint_removed' | 'parameter_changed' | 'response_changed' | 'authentication_changed';
    description: string;
    affectedEndpoint: string;
    oldValue?: any;
    newValue?: any;
    migrationGuide?: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  migrationGuide: {
    fromVersion: string;
    toVersion: string;
    steps: Array<{
      step: number;
      description: string;
      codeExamples?: Array<{
        language: string;
        code: string;
      }>;
    }>;
    automatedTools?: Array<{
      name: string;
      description: string;
      url?: string;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  compatibility: {
    backwardCompatible: boolean;
    forwardCompatible: boolean;
    compatibleVersions: string[];
    incompatibleVersions: string[];
  };

  @Column({ type: 'jsonb', nullable: true })
  documentation: {
    openapiSpec?: string;
    postmanCollection?: string;
    examples?: Array<{
      language: string;
      title: string;
      code: string;
    }>;
    tutorials?: Array<{
      title: string;
      url: string;
    }>;
    faq?: Array<{
      question: string;
      answer: string;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  notifications: {
    onDeprecation?: Array<{
      type: 'email' | 'slack' | 'webhook';
      target: string;
      daysBefore: number;
      template?: string;
    }>;
    onRetirement?: Array<{
      type: 'email' | 'slack' | 'webhook';
      target: string;
      daysBefore: number;
      template?: string;
    }>;
    onBreakingChange?: Array<{
      type: 'email' | 'slack' | 'webhook';
      target: string;
      template?: string;
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  usageStats: {
    totalRequests: number;
    activeUsers: number;
    endpointsUsage: Record<string, number>;
    errorRate: number;
    avgResponseTime: number;
    lastUpdated: Date;
  };

  @Column({ type: 'jsonb', nullable: true })
  monitoring: {
    deprecatedEndpoints: Array<{
      endpoint: string;
      usageCount: number;
      lastUsed: Date;
      migrationRate: number;
    }>;
    versionAdoption: {
      currentVersionUsers: number;
      previousVersionUsers: number;
      adoptionRate: number;
    };
  };

  @Column({ type: 'jsonb', nullable: true })
  rolloutStrategy: {
    type: 'immediate' | 'gradual' | 'canary';
    percentage?: number;
    userWhitelist?: string[];
    environmentWhitelist?: string[];
    schedule?: {
      startDate: Date;
      endDate: Date;
      phases: Array<{
        phase: number;
        percentage: number;
        startDate: Date;
        endDate: Date;
      }>;
    };
  };

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isDefault: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  auditLog: Array<{
    action: 'create' | 'update' | 'deprecate' | 'retire' | 'activate' | 'deactivate';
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