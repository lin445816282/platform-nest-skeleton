import { Module, DynamicModule, Provider } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { User } from '../auth/entities/user.entity';
import { Role } from '../auth/entities/role.entity';
import { Permission } from '../auth/entities/permission.entity';

import { QueryBuilder } from './builders/query-builder';

import { DynamicCrudService } from './services/dynamic-crud.service';

import { DynamicCrudController } from './controllers/dynamic-crud.controller';

import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuditInterceptor } from '../auth/interceptors/audit.interceptor';

export interface DynamicCrudModuleOptions {
  entities?: any[];
}

@Module({})
export class DynamicCrudModule {
  static forRoot(options: DynamicCrudModuleOptions = {}): DynamicModule {
    const { entities = [] } = options;
    
    const defaultEntities = [User, Role, Permission];
    const allEntities = [...defaultEntities, ...entities];

    const providers: Provider[] = [
      QueryBuilder,
      DynamicCrudService,
      RolesGuard,
      PermissionsGuard,
      AuditInterceptor,
    ];

    allEntities.forEach(entity => {
      const entityName = entity.name.toLowerCase();
      
      providers.push({
        provide: `DynamicCrudService_${entityName}`,
        useFactory: (
          repository: any,
          queryBuilder: QueryBuilder<any>,
          redis: any,
          eventEmitter: any,
        ) => {
          return new DynamicCrudService(
            repository,
            queryBuilder,
            redis,
            eventEmitter,
          );
        },
        inject: [
          `${entity.name}Repository`,
          QueryBuilder,
          'default',
          EventEmitterModule,
        ],
      });
    });

    return {
      module: DynamicCrudModule,
      imports: [
        TypeOrmModule.forFeature(allEntities),
        EventEmitterModule.forRoot(),
      ],
      controllers: [DynamicCrudController],
      providers,
      exports: [
        QueryBuilder,
        DynamicCrudService,
        TypeOrmModule,
        ...providers.filter(p => 
          typeof p === 'object' && 
          'provide' in p && 
          (p.provide as string).startsWith('DynamicCrudService_')
        ),
      ],
    };
  }

  static forFeature(entities: any[]): DynamicModule {
    return this.forRoot({ entities });
  }
}