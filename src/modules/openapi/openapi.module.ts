// @ts-nocheck

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';

import { ApiKey } from './entities/api-key.entity';
import { ApiRequestLog } from './entities/api-request-log.entity';
import { IdempotencyKey } from './entities/idempotency.entity';

import { HmacService } from './services/hmac.service';
import { IdempotencyService } from './services/idempotency.service';
import { RateLimitService } from './services/rate-limit.service';
import { ApiRequestLogService } from './services/api-request-log.service';
import { OpenapiService } from './services/openapi.service';

import { OpenapiController } from './controllers/openapi.controller';

import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuditInterceptor } from '../auth/interceptors/audit.interceptor';

import { RedisModule } from '@nestjs-modules/ioredis';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApiKey, ApiRequestLog, IdempotencyKey]),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB || '0'),
      },
      defaultJobOptions: {
        removeOnComplete: 1000,
        removeOnFail: 100,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    }),
    BullModule.registerQueue({
      name: 'api_webhook',
      defaultJobOptions: {
        priority: 2,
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
    ThrottlerModule.forRoot({
      ttl: 60,
      limit: 100,
    }),
  ],
  controllers: [OpenapiController],
  providers: [
    HmacService,
    IdempotencyService,
    RateLimitService,
    ApiRequestLogService,
    OpenapiService,
    RolesGuard,
    PermissionsGuard,
    AuditInterceptor,
  ],
  exports: [
    HmacService,
    IdempotencyService,
    RateLimitService,
    ApiRequestLogService,
    OpenapiService,
    TypeOrmModule,
  ],
})
export class OpenapiModule {}