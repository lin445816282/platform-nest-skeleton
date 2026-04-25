import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { testDatabaseConfig } from './config/test.config';

import { CommonModule } from './common/common.module';

import { AuthModule } from './modules/auth/auth.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DynamicCrudModule } from './modules/dynamic-crud/dynamic-crud.module';
import { OpenapiModule } from './modules/openapi/openapi.module';
import { GovernanceModule } from './modules/governance/governance.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(testDatabaseConfig),

    CommonModule,

    AuthModule,
    DashboardModule,
    DynamicCrudModule,
    OpenapiModule,
    GovernanceModule,
  ],
})
export class TestAppModule {}