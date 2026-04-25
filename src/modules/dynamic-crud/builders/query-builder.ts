// @ts-nocheck

import { Injectable, BadRequestException } from '@nestjs/common';
import { Repository, SelectQueryBuilder, ObjectLiteral, FindOptionsWhere, FindOptionsOrder, FindOptionsRelations, FindManyOptions, FindOneOptions, In, Like, Between, IsNull, Not, LessThan, LessThanOrEqual, MoreThan, MoreThanOrEqual, Equal, Not as NotEqual } from 'typeorm';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import * as crypto from 'crypto';
import { DynamicQueryDto, FilterConditionDto, FilterGroupDto, SortDto, PaginationDto, RelationDto, LockDto, CacheDto } from '../dtos/dynamic-query.dto';

@Injectable()
export class QueryBuilder<T extends ObjectLiteral> {
  constructor(@InjectRedis() private readonly redis: Redis) {}

  async buildFindOptions(
    repository: Repository<T>,
    query: DynamicQueryDto,
    entityName: string,
  ): Promise<FindManyOptions<T>> {
    const options: FindManyOptions<T> = {};

    if (query.filters) {
      options.where = this.buildWhereConditions(query.filters);
    }

    if (query.sort && query.sort.length > 0) {
      options.order = this.buildOrder(query.sort);
    }

    if (query.select && query.select.length > 0) {
      options.select = query.select as any;
    }

    if (query.relations) {
      options.relations = this.buildRelations(query.relations);
    }

     if (query.withDeleted) {
      options.withDeleted = true;
    }

    if (query.distinct) {
      (options as any).distinct = true;
    }

     if (query.lock) {
      options.lock = this.buildLock(query.lock);
    }

    if (query.cache?.enabled) {
      const cacheKey = await this.buildCacheKey(repository, query, entityName);
      options.cache = {
        id: cacheKey,
        milliseconds: query.cache.ttl * 1000,
      };
    }

    return options;
  }

  private buildWhereConditions(
    filters: Record<string, FilterConditionDto | FilterGroupDto[]>,
  ): FindOptionsWhere<T> | FindOptionsWhere<T>[] {
    const where: FindOptionsWhere<T> = {};

    for (const [field, condition] of Object.entries(filters)) {
      if (Array.isArray(condition)) {
         const groupConditions = condition.map(group => this.buildGroupCondition(group));
        (where as any)[field] = groupConditions;
      } else {
        (where as any)[field] = this.buildFieldCondition(condition);
      }
    }

    return where;
  }

  private buildGroupCondition(group: FilterGroupDto): FindOptionsWhere<T> {
    const conditions = group.conditions.map(cond => {
      if ('operator' in cond) {
         return this.buildGroupCondition(cond as FilterGroupDto);
      } else {
        return this.buildFieldCondition(cond as FilterConditionDto);
      }
    });

    return conditions[0] as FindOptionsWhere<T>;
  }

  private buildFieldCondition(condition: FilterConditionDto): any {
    const result: any = {};

    if (condition.$eq !== undefined) {
      return Equal(condition.$eq);
    }

    if (condition.$ne !== undefined) {
      return NotEqual(condition.$ne);
    }

    if (condition.$gt !== undefined) {
      return MoreThan(condition.$gt);
    }

    if (condition.$gte !== undefined) {
      return MoreThanOrEqual(condition.$gte);
    }

    if (condition.$lt !== undefined) {
      return LessThan(condition.$lt);
    }

    if (condition.$lte !== undefined) {
      return LessThanOrEqual(condition.$lte);
    }

    if (condition.$like !== undefined) {
      return Like(condition.$like);
    }

    if (condition.$ilike !== undefined) {
       return Like(condition.$ilike);
    }

    if (condition.$in !== undefined) {
      return In(condition.$in);
    }

    if (condition.$notIn !== undefined) {
      return Not(In(condition.$notIn));
    }

    if (condition.$between !== undefined) {
      return Between(condition.$between[0], condition.$between[1]);
    }

    if (condition.$isNull !== undefined) {
      return condition.$isNull ? IsNull() : Not(IsNull());
    }

    if (condition.$notNull !== undefined) {
      return condition.$notNull ? Not(IsNull()) : IsNull();
    }

    if (condition.$jsonContains !== undefined) {
      return condition.$jsonContains;
    }

    if (condition.$jsonPath !== undefined) {
      return condition.$jsonPath;
    }

    throw new BadRequestException(`Error: JSON.stringify(condition)`);
  }

  private buildOrder(sort: SortDto[]): FindOptionsOrder<T> {
    const order: FindOptionsOrder<T> = {};

    for (const item of sort) {
      (order as any)[item.field] = item.order || 'ASC';
    }

    return order;
  }

  private buildRelations(
    relations: Record<string, boolean | RelationDto>,
  ): FindOptionsRelations<T> {
    const result: FindOptionsRelations<T> = {};

    for (const [relation, config] of Object.entries(relations)) {
      if (typeof config === 'boolean') {
        (result as any)[relation] = config;
      } else {
        (result as any)[relation] = true;
      }
    }

    return result;
  }

  private buildLock(lock: LockDto): any {
    return {
      mode: lock.mode,
      tables: lock.tables,
    };
  }

  private async buildCacheKey(
    repository: Repository<T>,
    query: DynamicQueryDto,
    entityName: string,
  ): Promise<string> {
    const cacheKey = query.cache?.key;

    if (cacheKey) {
      return `query:${entityName}:${cacheKey}`;
    }

    const queryString = JSON.stringify({
      filters: query.filters,
      sort: query.sort,
      select: query.select,
      relations: query.relations,
      withDeleted: query.withDeleted,
      distinct: query.distinct,
    });

    const hash = crypto.createHash('md5').update(queryString).digest('hex');
    return `query:${entityName}:${hash}`;
  }

  buildQueryBuilder(
    repository: Repository<T>,
    query: DynamicQueryDto,
  ): SelectQueryBuilder<T> {
    const qb = repository.createQueryBuilder('entityName' as any);

    if (query.filters) {
      this.applyWhereToQueryBuilder(qb, query.filters);
    }

    if (query.sort && query.sort.length > 0) {
      this.applyOrderToQueryBuilder(qb, query.sort);
    }

    if (query.select && query.select.length > 0) {
      qb.select(query.select.map(field => `${qb.alias}.${field}`));
    }

    if (query.relations) {
      this.applyRelationsToQueryBuilder(qb, query.relations);
    }

    if (query.groupBy && query.groupBy.length > 0) {
      qb.groupBy(query.groupBy.map((field: string) => `${qb.alias}.${field}`));
    }

    if (query.having) {
      this.applyHavingToQueryBuilder(qb, query.having);
    }

    if (query.distinct) {
      qb.distinct(true);
    }

     if (query.withDeleted) {
      qb.withDeleted();
    }

     if (query.lock) {
      this.applyLockToQueryBuilder(qb, query.lock);
    }

    return qb;
  }

  private applyWhereToQueryBuilder(
    qb: SelectQueryBuilder<T>,
    filters: Record<string, FilterConditionDto | FilterGroupDto[]>,
  ): void {
    let whereIndex = 0;

    for (const [field, condition] of Object.entries(filters)) {
      if (Array.isArray(condition)) {
         condition.forEach((group, groupIndex) => {
          this.applyGroupConditionToQueryBuilder(qb, group, `${field}_${groupIndex}`);
        });
      } else {
        this.applyFieldConditionToQueryBuilder(qb, field, condition, whereIndex);
        whereIndex++;
      }
    }
  }

  private applyGroupConditionToQueryBuilder(
    qb: SelectQueryBuilder<T>,
    group: FilterGroupDto,
    paramPrefix: string,
  ): void {
    const conditions = group.conditions.map((cond, index) => {
      if ('operator' in cond) {
         return this.applyGroupConditionToQueryBuilder(qb, cond as FilterGroupDto, `${paramPrefix}_${index}`);
      } else {
        return this.applyFieldConditionToQueryBuilder(qb, '', cond as FilterConditionDto, index);
      }
    });

    if (group.operator === 'AND') {
      qb.andWhere(`(${conditions.join(' AND ')})`);
    } else {
      qb.orWhere(`(${conditions.join(' OR ')})`);
    }
  }

  private applyFieldConditionToQueryBuilder(
    qb: SelectQueryBuilder<T>,
    field: string,
    condition: FilterConditionDto,
    index: number,
  ): string {
    const paramName = `param_${index}`;
    let conditionString = '';

    if (condition.$eq !== undefined) {
      conditionString = `${field} = :${paramName}`;
      qb.setParameter(paramName, condition.$eq);
    } else if (condition.$ne !== undefined) {
      conditionString = `${field} != :${paramName}`;
      qb.setParameter(paramName, condition.$ne);
    } else if (condition.$gt !== undefined) {
      conditionString = `${field} > :${paramName}`;
      qb.setParameter(paramName, condition.$gt);
    } else if (condition.$gte !== undefined) {
      conditionString = `${field} >= :${paramName}`;
      qb.setParameter(paramName, condition.$gte);
    } else if (condition.$lt !== undefined) {
      conditionString = `${field} < :${paramName}`;
      qb.setParameter(paramName, condition.$lt);
    } else if (condition.$lte !== undefined) {
      conditionString = `${field} <= :${paramName}`;
      qb.setParameter(paramName, condition.$lte);
    } else if (condition.$like !== undefined) {
      conditionString = `${field} LIKE :${paramName}`;
      qb.setParameter(paramName, condition.$like);
    } else if (condition.$ilike !== undefined) {
      conditionString = `${field} ILIKE :${paramName}`;
      qb.setParameter(paramName, condition.$ilike);
    } else if (condition.$in !== undefined) {
      conditionString = `${field} IN (:...${paramName})`;
      qb.setParameter(paramName, condition.$in);
    } else if (condition.$notIn !== undefined) {
      conditionString = `${field} NOT IN (:...${paramName})`;
      qb.setParameter(paramName, condition.$notIn);
    } else if (condition.$between !== undefined) {
      conditionString = `${field} BETWEEN :${paramName}_start AND :${paramName}_end`;
      qb.setParameter(`${paramName}_start`, condition.$between[0]);
      qb.setParameter(`${paramName}_end`, condition.$between[1]);
    } else if (condition.$isNull !== undefined) {
      conditionString = condition.$isNull ? `${field} IS NULL` : `${field} IS NOT NULL`;
    } else if (condition.$notNull !== undefined) {
      conditionString = condition.$notNull ? `${field} IS NOT NULL` : `${field} IS NULL`;
    } else if (condition.$jsonContains !== undefined) {
      conditionString = `JSON_CONTAINS(${field}, :${paramName})`;
      qb.setParameter(paramName, JSON.stringify(condition.$jsonContains));
    } else if (condition.$jsonPath !== undefined) {
      conditionString = `JSON_EXTRACT(${field}, :${paramName}_path) = :${paramName}_value`;
      qb.setParameter(`${paramName}_path`, condition.$jsonPath.path);
      qb.setParameter(`${paramName}_value`, condition.$jsonPath.value);
    }

    return conditionString;
  }

  private applyOrderToQueryBuilder(qb: SelectQueryBuilder<T>, sort: SortDto[]): void {
    sort.forEach(item => {
      const order = item.order || 'ASC';
      const nulls = item.nulls ? `NULLS ${item.nulls}` : '';
      qb.addOrderBy(`${qb.alias}.${item.field}`, order, nulls);
    });
  }

  private applyRelationsToQueryBuilder(
    qb: SelectQueryBuilder<T>,
    relations: Record<string, boolean | RelationDto>,
  ): void {
    for (const [relation, config] of Object.entries(relations)) {
      if (typeof config === 'boolean' && config) {
        qb.leftJoinAndSelect(`${qb.alias}.${relation}`, relation);
      } else if (typeof config === 'object') {
        const relationConfig = config as RelationDto;
        qb.leftJoinAndSelect(`${qb.alias}.${relation}`, relation);
        
        if (relationConfig.select && relationConfig.select.length > 0) {
          qb.addSelect(relationConfig.select.map(s => `${relation}.${s}`));
        }
      }
    }
  }

  private applyHavingToQueryBuilder(
    qb: SelectQueryBuilder<T>,
    having: Record<string, any>,
  ): void {
     for (const [field, condition] of Object.entries(having)) {
      qb.having(`${field} = :${field}`, { [field]: condition });
    }
  }

  private applyLockToQueryBuilder(qb: SelectQueryBuilder<T>, lock: LockDto): void {
    qb.setLock(lock.mode as any);
  }

  applyPaginationToQueryBuilder(
    qb: SelectQueryBuilder<T>,
    pagination: PaginationDto,
  ): void {
    if (pagination.cursor) {
      this.applyCursorPagination(qb, pagination);
    } else {
      const skip = (pagination.page - 1) * pagination.size;
      qb.skip(skip).take(pagination.size);
    }
  }

  private applyCursorPagination(qb: SelectQueryBuilder<T>, pagination: PaginationDto): void {
    const cursor = JSON.parse(Buffer.from(pagination.cursor, 'base64').toString());
    
     for (const [field, value] of Object.entries(cursor)) {
      if (pagination.direction === 'forward') {
        qb.andWhere(`${qb.alias}.${field} > :${field}`, { [field]: value });
      } else {
        qb.andWhere(`${qb.alias}.${field} < :${field}`, { [field]: value });
      }
    }
    
    qb.take(pagination.size);
  }

  async clearQueryCache(entityName: string, pattern?: string): Promise<void> {
    const cachePattern = pattern ? `query:${entityName}:${pattern}` : `query:${entityName}:*`;
    const keys = await this.redis.keys(cachePattern);
    
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
