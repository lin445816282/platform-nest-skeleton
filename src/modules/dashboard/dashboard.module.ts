import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';

import { ExportTask } from './entities/export-task.entity';
import { MaterializedView } from './entities/materialized-view.entity';

import { ExportService } from './services/export.service';
import { MaterializedViewService } from './services/materialized-view.service';
import { DashboardService } from './services/dashboard.service';

import { DashboardController } from './controllers/dashboard.controller';

import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuditInterceptor } from '../auth/interceptors/audit.interceptor';

import { DynamicCrudModule } from '../dynamic-crud/dynamic-crud.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ExportTask, MaterializedView]),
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
      name: 'export',
      defaultJobOptions: {
        priority: 3,
      },
    }),
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    DynamicCrudModule.forRoot(),
  ],
  controllers: [DashboardController],
  providers: [
    ExportService,
    MaterializedViewService,
    DashboardService,
    RolesGuard,
    PermissionsGuard,
    AuditInterceptor,
  ],
  exports: [
    ExportService,
    MaterializedViewService,
    DashboardService,
    TypeOrmModule,
  ],
})
export class DashboardModule {}