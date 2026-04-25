// @ts-nocheck

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { TerminusModule } from '@nestjs/terminus';
import { ScheduleModule } from '@nestjs/schedule';
import { validateEnv } from './config/env.validation';

import { CommonModule } from './common/common.module';

import { AuthModule } from './modules/auth/auth.module';
import { DynamicCrudModule } from './modules/dynamic-crud/dynamic-crud.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { OpenapiModule } from './modules/openapi/openapi.module';
import { AuditModule } from './modules/audit/audit.module';
import { GovernanceModule } from './modules/governance/governance.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV || 'development'}`, '.env'],
      validate: validateEnv,
      cache: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get<string>('DATABASE_URL'),
        ssl: configService.get<boolean>('DATABASE_SSL', false),
        autoLoadEntities: true,
        synchronize: configService.get<string>('NODE_ENV') === 'development',
        logging: configService.get<string>('NODE_ENV') === 'development',
        poolSize: configService.get<number>('DATABASE_POOL_MAX', 20),
        extra: {
          max: configService.get<number>('DATABASE_POOL_MAX', 20),
          min: configService.get<number>('DATABASE_POOL_MIN', 5),
        },
      }),
      inject: [ConfigService],
    }),

    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        ttl: configService.get<number>('THROTTLE_TTL', 300),
        limit: configService.get<number>('THROTTLE_LIMIT', 10),
      }),
      inject: [ConfigService],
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

    TerminusModule.forRoot({
      errorLogStyle: 'pretty',
      gracefulShutdownTimeoutMs: 1000,
    }),

    ScheduleModule.forRoot(),

    CommonModule,

    AuthModule,
    DynamicCrudModule.forRoot(),
    DashboardModule,
    OpenapiModule,
    AuditModule,
    GovernanceModule,
  ],
})
export class AppModule {}