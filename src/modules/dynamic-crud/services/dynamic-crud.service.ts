// @ts-nocheck

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ObjectLiteral, FindOptionsWhere, DeepPartial, FindOneOptions, FindManyOptions } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import * as crypto from 'crypto';
import { QueryBuilder } from '../builders/query-builder';
import { DynamicQueryDto, PaginatedResponseDto, CursorPaginatedResponseDto } from '../dtos/dynamic-query.dto';

@Injectable()
export class DynamicCrudService<T extends ObjectLiteral> {
  constructor(
    @InjectRepository(Object) private readonly repository: Repository<T>,
    private readonly queryBuilder: QueryBuilder<T>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async find(
    query: DynamicQueryDto,
    entityName: string,
  ): Promise<PaginatedResponseDto<T> | CursorPaginatedResponseDto<T>> {
    try {
      const options = await this.queryBuilder.buildFindOptions(this.repository, query, entityName);
      
      let items: T[];
      let total: number;

      if (query.pagination?.cursor) {
        const qb = this.queryBuilder.buildQueryBuilder(this.repository, query);
        this.queryBuilder.applyPaginationToQueryBuilder(qb, query.pagination);
        
        items = await qb.getMany();
        total = await qb.getCount();
        
        return this.buildCursorPaginatedResponse(items, query.pagination, total);
      } else {
        const [result, count] = await this.repository.findAndCount(options as FindManyOptions<T>);
        items = result;
        total = count;
        
        return this.buildPaginatedResponse(items, query.pagination, total);
      }
    } catch (error) {
      this.eventEmitter.emit('crud.query.error', {
        entity: entityName,
        query,
        error: error.message,
        timestamp: new Date(),
      });
      
      throw new BadRequestException(`Error: error.message`);
    }
  }

  async findOne(
    id: string,
    query: DynamicQueryDto,
    entityName: string,
  ): Promise<T> {
    try {
      const options = await this.queryBuilder.buildFindOptions(this.repository, query, entityName);
      const findOneOptions: FindOneOptions<T> = {
        ...options,
        where: { id, ...options.where } as FindOptionsWhere<T>,
      };

      const entity = await this.repository.findOne(findOneOptions);

      if (!entity) {
        throw new NotFoundException(`${entityName} 不存在`);
      }

      return entity;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      
      this.eventEmitter.emit('crud.find.error', {
        entity: entityName,
        id,
        error: error.message,
        timestamp: new Date(),
      });
      
      throw new BadRequestException(`Error: error.message`);
    }
  }

  async create(
    data: DeepPartial<T>,
    entityName: string,
    userId?: string,
  ): Promise<T> {
    try {
      await this.checkUniqueConstraints(data, entityName);

      const entity = this.repository.create(data);
      
      if (userId) {
        this.setAuditFields(entity, 'create', userId);
      }

      const savedEntity = await this.repository.save(entity);

      await this.clearEntityCache(entityName);

      this.eventEmitter.emit('crud.created', {
        entity: entityName,
        id: savedEntity['id'],
        data,
        userId,
        timestamp: new Date(),
      });

      return savedEntity;
    } catch (error) {
      this.eventEmitter.emit('crud.create.error', {
        entity: entityName,
        data,
        error: error.message,
        timestamp: new Date(),
      });

      if (error.code === '23505') {
        throw new ConflictException(`${entityName} 已存在`);
      }
      
      throw new BadRequestException(`Error: error.message`);
    }
  }

  async update(
    id: string,
    data: DeepPartial<T>,
    entityName: string,
    userId?: string,
  ): Promise<T> {
    try {
      const existingEntity = await this.repository.findOne({ where: { id } as FindOptionsWhere<T> });
      
      if (!existingEntity) {
        throw new NotFoundException(`${entityName} 不存在`);
      }

      await this.checkUniqueConstraints(data, entityName, id);

      const updatedEntity = this.repository.merge(existingEntity, data);
      
      if (userId) {
        this.setAuditFields(updatedEntity, 'update', userId);
      }

      const savedEntity = await this.repository.save(updatedEntity);

      await this.clearEntityCache(entityName, id);

      this.eventEmitter.emit('crud.updated', {
        entity: entityName,
        id,
        oldData: existingEntity,
        newData: savedEntity,
        userId,
        timestamp: new Date(),
      });

      return savedEntity;
    } catch (error) {
      this.eventEmitter.emit('crud.update.error', {
        entity: entityName,
        id,
        data,
        error: error.message,
        timestamp: new Date(),
      });

      if (error instanceof NotFoundException) {
        throw error;
      }
      
      if (error.code === '23505') {
        throw new ConflictException(`Error: entityName`);
      }
      
      throw new BadRequestException(`Error: error.message`);
    }
  }

  async softDelete(
    id: string,
    entityName: string,
    userId?: string,
  ): Promise<void> {
    try {
      const existingEntity = await this.repository.findOne({ where: { id } as FindOptionsWhere<T> });
      
      if (!existingEntity) {
        throw new NotFoundException(`${entityName} 不存在`);
      }

      if (existingEntity['deletedAt']) {
        throw new BadRequestException(`Error: entityName`);
      }

      existingEntity['deletedAt'] = new Date();
      
      if (userId) {
        this.setAuditFields(existingEntity, 'delete', userId);
      }

      await this.repository.save(existingEntity);

      await this.clearEntityCache(entityName, id);

      this.eventEmitter.emit('crud.deleted', {
        entity: entityName,
        id,
        data: existingEntity,
        userId,
        timestamp: new Date(),
      });
    } catch (error) {
      this.eventEmitter.emit('crud.delete.error', {
        entity: entityName,
        id,
        error: error.message,
        timestamp: new Date(),
      });

      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      
      throw new InternalServerErrorException(`Error: error.message`);
    }
  }

  async restore(
    id: string,
    entityName: string,
    userId?: string,
  ): Promise<T> {
    try {
      const deletedEntity = await this.repository.findOne({
        where: { id } as FindOptionsWhere<T>,
        withDeleted: true,
      });
      
      if (!deletedEntity) {
        throw new NotFoundException(`${entityName} 不存在`);
      }

      if (!deletedEntity['deletedAt']) {
        throw new BadRequestException(`Error: entityName`);
      }

      deletedEntity['deletedAt'] = null;
      
      if (userId) {
        this.setAuditFields(deletedEntity, 'restore', userId);
      }

      const restoredEntity = await this.repository.save(deletedEntity);

      await this.clearEntityCache(entityName, id);

      this.eventEmitter.emit('crud.restored', {
        entity: entityName,
        id,
        userId,
        timestamp: new Date(),
      });

      return restoredEntity;
    } catch (error) {
      this.eventEmitter.emit('crud.restore.error', {
        entity: entityName,
        id,
        error: error.message,
        timestamp: new Date(),
      });

      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      
      throw new InternalServerErrorException(`Error: error.message`);
    }
  }

  async batch(
    operations: Array<{
      type: 'create' | 'update' | 'delete' | 'restore';
      id?: string;
      data?: DeepPartial<T>;
    }>,
    entityName: string,
    userId?: string,
  ): Promise<Array<T | void>> {
    const results = [];
    
    const queryRunner = this.repository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      for (const operation of operations) {
        let result: T | void;

        switch (operation.type) {
          case 'create':
            result = await this.create(operation.data, entityName, userId);
            break;
          case 'update':
            result = await this.update(operation.id, operation.data, entityName, userId);
            break;
          case 'delete':
            await this.softDelete(operation.id, entityName, userId);
            break;
          case 'restore':
            result = await this.restore(operation.id, entityName, userId);
            break;
        }

        results.push(result);
      }

      await queryRunner.commitTransaction();
      
      await this.clearEntityCache(entityName);

      this.eventEmitter.emit('crud.batch.completed', {
        entity: entityName,
        operations: operations.length,
        userId,
        timestamp: new Date(),
      });

      return results;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      
      this.eventEmitter.emit('crud.batch.error', {
        entity: entityName,
        operations,
        error: error.message,
        timestamp: new Date(),
      });
      
      throw new BadRequestException(`Error: error.message`);
    } finally {
      await queryRunner.release();
    }
  }

  private async checkUniqueConstraints(
    data: DeepPartial<T>,
    entityName: string,
    excludeId?: string,
  ): Promise<void> {
    const uniqueFields = this.getUniqueFields(entityName);
    
    for (const field of uniqueFields) {
      if (data[field] !== undefined) {
        const where: FindOptionsWhere<T> = { [field]: data[field] } as FindOptionsWhere<T>;
        
        if (excludeId) {
          where['id'] = Not(excludeId) as any;
        }

        const existing = await this.repository.findOne({ where });
        
        if (existing) {
          throw new ConflictException(`${field} '${data[field]}' 已存在`);
        }
      }
    }
  }

  private getUniqueFields(entityName: string): string[] {
    const entityUniqueFields: Record<string, string[]> = {
      users: ['username', 'email'],
      roles: ['name', 'code'],
      permissions: ['code'],
    };

    return entityUniqueFields[entityName] || [];
  }

  private setAuditFields(entity: T, action: string, userId: string): void {
    const now = new Date();
    
    switch (action) {
      case 'create':
        entity['createdBy'] = userId;
        entity['createdAt'] = now;
        entity['updatedBy'] = userId;
        entity['updatedAt'] = now;
        break;
      case 'update':
        entity['updatedBy'] = userId;
        entity['updatedAt'] = now;
        break;
      case 'delete':
      case 'restore':
        entity['updatedBy'] = userId;
        entity['updatedAt'] = now;
        break;
    }
  }

  private async clearEntityCache(entityName: string, id?: string): Promise<void> {
    if (id) {
      await this.redis.del(`entity:${entityName}:${id}`);
    }
    
    await this.queryBuilder.clearQueryCache(entityName);
  }

  private buildPaginatedResponse(
    items: T[],
    pagination: DynamicQueryDto['pagination'],
    total: number,
  ): PaginatedResponseDto<T> {
    const page = pagination?.page || 1;
    const size = pagination?.size || 20;
    const totalPages = Math.ceil(total / size);

    return {
      items,
      total,
      page,
      size,
      totalPages,
      hasPrevious: page > 1,
      hasNext: page < totalPages,
    };
  }

  private buildCursorPaginatedResponse(
    items: T[],
    pagination: DynamicQueryDto['pagination'],
    total: number,
  ): CursorPaginatedResponseDto<T> {
    const limit = pagination?.size || 20;
    const hasMore = items.length === limit;

    let nextCursor: string | undefined;
    let previousCursor: string | undefined;

    if (hasMore && items.length > 0) {
      const lastItem = items[items.length - 1];
      const cursorData = {
        id: lastItem['id'],
        createdAt: lastItem['createdAt'],
      };
      nextCursor = Buffer.from(JSON.stringify(cursorData)).toString('base64');
    }

    if (pagination?.cursor && pagination.direction === 'forward') {
      const firstItem = items[0];
      const cursorData = {
        id: firstItem['id'],
        createdAt: firstItem['createdAt'],
      };
      previousCursor = Buffer.from(JSON.stringify(cursorData)).toString('base64');
    }

    return {
      items,
      nextCursor,
      previousCursor,
      hasMore,
    };
  }

  async getStatistics(entityName: string): Promise<any> {
    const cacheKey = `stats:${entityName}`;
    const cached = await this.redis.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    try {
      const stats = {
        total: await this.repository.count(),
        active: await this.repository.count({ where: { status: 'active' } as FindOptionsWhere<T> }),
        deleted: await this.repository.count({ where: { deletedAt: Not(null) } as FindOptionsWhere<T> }),
        todayCreated: await this.getTodayCreatedCount(),
        lastUpdated: await this.getLastUpdatedDate(),
      };

      await this.redis.setex(cacheKey, 300, JSON.stringify(stats));

      return stats;
    } catch (error) {
      this.eventEmitter.emit('crud.stats.error', {
        entity: entityName,
        error: error.message,
        timestamp: new Date(),
      });
      
      throw new InternalServerErrorException(`Error: error.message`);
    }
  }

  private async getTodayCreatedCount(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return await this.repository.count({
      where: {
        createdAt: Between(today, tomorrow),
      } as FindOptionsWhere<T>,
    });
  }

  private async getLastUpdatedDate(): Promise<Date | null> {
    const result = await this.repository
      .createQueryBuilder('entity')
      .select('MAX(entity.updatedAt)', 'lastUpdated')
      .getRawOne();

    return result?.lastUpdated || null;
  }
}