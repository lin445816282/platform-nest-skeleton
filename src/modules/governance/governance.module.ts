import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule } from '@nestjs/config';

import { FeatureFlag } from './entities/feature-flag.entity';
import { HealthCheck } from './entities/health-check.entity';
import { Configuration } from './entities/configuration.entity';
import { ErrorCode } from './entities/error-code.entity';
import { ApiVersion } from './entities/api-version.entity';
import { AuditTrail } from './entities/audit-trail.entity';

import { FeatureFlagService } from './services/feature-flag.service';
import { HealthCheckService } from './services/health-check.service';
import { ConfigurationService } from './services/configuration.service';
import { ErrorCodeService } from './services/error-code.service';
import { ApiVersionService } from './services/api-version.service';
import { AuditTrailService } from './services/audit-trail.service';
import { GovernanceService } from './services/governance.service';

import { FeatureFlagController } from './controllers/feature-flag.controller';
import { HealthCheckController } from './controllers/health-check.controller';
import { ConfigurationController } from './controllers/configuration.controller';
import { ErrorCodeController } from './controllers/error-code.controller';
import { ApiVersionController } from './controllers/api-version.controller';
import { AuditTrailController } from './controllers/audit-trail.controller';
import { GovernanceController } from './controllers/governance.controller';

import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuditInterceptor } from '../auth/interceptors/audit.interceptor';

import { RedisModule } from '@nestjs-modules/ioredis';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FeatureFlag,
      HealthCheck,
      Configuration,
      ErrorCode,
      ApiVersion,
      AuditTrail,
    ]),
    BullModule.registerQueue({
      name: 'governance_tasks',
      defaultJobOptions: {
        priority: 1,
      },
    }),
    RedisModule.forRoot({
      type: 'single',
      url: `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`,
      options: {
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB || '0'),
        retryStrategy: (times: number) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
      },
    }),
    EventEmitterModule.forRoot({
      wildcard: true,
      delimiter: '.',
      newListener: false,
      removeListener: false,
      maxListeners: 20,
      verboseMemoryLeak: true,
      ignoreErrors: false,
    }),
    ScheduleModule.forRoot(),
    ConfigModule,
  ],
  controllers: [
    FeatureFlagController,
    HealthCheckController,
    ConfigurationController,
    ErrorCodeController,
    ApiVersionController,
    AuditTrailController,
    GovernanceController,
  ],
  providers: [
    FeatureFlagService,
    HealthCheckService,
    ConfigurationService,
    ErrorCodeService,
    ApiVersionService,
    AuditTrailService,
    GovernanceService,
    RolesGuard,
    PermissionsGuard,
    AuditInterceptor,
  ],
  exports: [
    FeatureFlagService,
    HealthCheckService,
    ConfigurationService,
    ErrorCodeService,
    ApiVersionService,
    AuditTrailService,
    GovernanceService,
    TypeOrmModule,
  ],
})
export class GovernanceModule {}