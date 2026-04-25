import { Injectable, Inject, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import * as cronParser from 'cron-parser';
import { MaterializedView } from '../entities/materialized-view.entity';
import { MaterializedViewCreateDto, MaterializedViewUpdateDto, MaterializedViewQueryDto, MaterializedViewResponseDto } from '../dtos/dashboard.dto';

@Injectable()
export class MaterializedViewService {
  private readonly logger = new Logger(MaterializedViewService.name);

  constructor(
    @InjectRepository(MaterializedView)
    private readonly materializedViewRepository: Repository<MaterializedView>,
    @Inject(DataSource)
    private readonly dataSource: DataSource,
    @InjectRedis()
    private readonly redis: Redis,
  ) {}

  private async getViewStats(viewName: string): Promise<{ rowCount: number; dataSizeBytes: number; indexSizeBytes: number }> {
    try {
      const [rowCountResult, sizeResult] = await Promise.all([
        this.dataSource.query(`SELECT COUNT(*) as count FROM ${viewName}`),
        this.dataSource.query(`
          SELECT 
            pg_total_relation_size('${viewName}') as total_size,
            pg_indexes_size('${viewName}') as index_size
        `),
      ]);

      return {
        rowCount: parseInt(rowCountResult[0].count),
        dataSizeBytes: parseInt(sizeResult[0].total_size) - parseInt(sizeResult[0].index_size),
        indexSizeBytes: parseInt(sizeResult[0].index_size),
      };
    } catch (error) {
      return {
        rowCount: 0,
        dataSizeBytes: 0,
        indexSizeBytes: 0,
      };
    }
  }

  private buildViewQuery(view: MaterializedView, queryDto: MaterializedViewQueryDto): any {
    const query = this.dataSource
      .createQueryBuilder()
      .select('*')
      .from(view.name, 'view');

    if (queryDto.params) {
      Object.entries(queryDto.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          query.andWhere(`view.${key} = :${key}`, { [key]: value });
        }
      });
    }

    const skip = (queryDto.page - 1) * queryDto.size;
    query.skip(skip).take(queryDto.size);

    return query;
  }

  private async clearViewCache(viewName: string): Promise<void> {
    const pattern = `materialized_view:${viewName}:*`;
    const keys = await this.redis.keys(pattern);
    
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }

  private async getTotalRowCount(): Promise<number> {
    const result = await this.materializedViewRepository
      .createQueryBuilder('view')
      .select('SUM(view.rowCount)', 'totalRows')
      .where('view.enabled = :enabled', { enabled: true })
      .getRawOne();

    return parseInt(result?.totalRows || '0');
  }

  private async getTotalDataSize(): Promise<number> {
    const result = await this.materializedViewRepository
      .createQueryBuilder('view')
      .select('SUM(view.dataSizeBytes)', 'totalSize')
      .where('view.enabled = :enabled', { enabled: true })
      .getRawOne();

    return parseInt(result?.totalSize || '0');
  }

  private async getRecentRefreshes(): Promise<any[]> {
    const views = await this.materializedViewRepository.find({
      where: { enabled: true },
      order: { lastRefreshAt: 'DESC' },
      take: 10,
    });

    return views
      .filter(view => view.lastRefreshAt)
      .map(view => ({
        viewId: view.id,
        viewName: view.name,
        lastRefreshAt: view.lastRefreshAt,
        refreshDurationMs: view.refreshDurationMs,
        rowCount: view.rowCount,
      }));
  }

  private async getPerformanceStats(): Promise<any> {
    const views = await this.materializedViewRepository.find({
      where: { enabled: true },
    });

    const stats = {
      totalQueries: 0,
      avgQueryTimeMs: 0,
      totalCacheHitRate: 0,
      viewsWithCache: 0,
    };

    let totalWeight = 0;

    views.forEach(view => {
      const metrics = view.performanceMetrics;
      if (metrics && metrics.queryCount > 0) {
        stats.totalQueries += metrics.queryCount;
        stats.avgQueryTimeMs += metrics.avgQueryTimeMs * metrics.queryCount;
        stats.totalCacheHitRate += metrics.cacheHitRate;
        totalWeight += metrics.queryCount;

        if (view.cacheConfig?.enabled) {
          stats.viewsWithCache++;
        }
      }
    });

    if (totalWeight > 0) {
      stats.avgQueryTimeMs /= totalWeight;
      stats.totalCacheHitRate /= views.length;
    }

    return stats;
  }

  private validateCronExpression(cronExpression: string): boolean {
    try {
      cronParser.parseExpression(cronExpression);
      return true;
    } catch (error) {
      return false;
    }
  }

  private calculateNextRefreshTime(cronExpression: string): Date {
    try {
      const interval = cronParser.parseExpression(cronExpression);
      return interval.next().toDate();
    } catch (error) {
      const nextRefresh = new Date();
      nextRefresh.setHours(nextRefresh.getHours() + 1);
      return nextRefresh;
    }
  }

  async create(createDto: MaterializedViewCreateDto): Promise<MaterializedViewResponseDto> {
    throw new Error('Method not implemented');
  }

  async findAll(queryDto: MaterializedViewQueryDto): Promise<MaterializedViewResponseDto[]> {
    throw new Error('Method not implemented');
  }

  async findOne(id: string): Promise<MaterializedViewResponseDto> {
    throw new Error('Method not implemented');
  }

  async update(id: string, updateDto: MaterializedViewUpdateDto): Promise<MaterializedViewResponseDto> {
    throw new Error('Method not implemented');
  }

  async remove(id: string): Promise<void> {
    throw new Error('Method not implemented');
  }

  async refresh(id: string): Promise<void> {
    throw new Error('Method not implemented');
  }

  async getData(id: string, queryDto: MaterializedViewQueryDto): Promise<any> {
    throw new Error('Method not implemented');
  }

  async getStats(): Promise<any> {
    throw new Error('Method not implemented');
  }
}