// @ts-nocheck

import { Injectable, Logger, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThan, MoreThan } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';

import { ExportTask } from '../entities/export-task.entity';
import { MaterializedView } from '../entities/materialized-view.entity';
import {
  DashboardStatsRequestDto,
  DashboardStatsResponseDto,
  RealTimeMetricsDto,
  RealTimeMetricsResponseDto,
  DashboardWidgetCreateDto,
  DashboardWidgetResponseDto,
  DashboardWidgetUpdateDto,
} from '../dtos/dashboard.dto';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);
  private readonly DASHBOARD_CACHE_PREFIX = 'dashboard:';

  constructor(
    @InjectRepository(ExportTask)
    private readonly exportTaskRepo: Repository<ExportTask>,
    @InjectRepository(MaterializedView)
    private readonly materializedViewRepo: Repository<MaterializedView>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async getDashboardStats(statsRequest: DashboardStatsRequestDto): Promise<DashboardStatsResponseDto> {
    const { startDate, endDate, granularity } = statsRequest;
    const cacheKey = `${this.DASHBOARD_CACHE_PREFIX}stats:${startDate}:${endDate}:${granularity}`;

    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const stats = await this.computeDashboardStats(startDate, endDate, granularity);
      await this.redis.setex(cacheKey, 300, JSON.stringify(stats));
      return stats;
    } catch (error) {
      this.logger.error('Failed to get dashboard stats', error);
      throw error;
    }
  }

  private async computeDashboardStats(startDate: Date, endDate: Date, granularity: string): Promise<DashboardStatsResponseDto> {
    const totalExports = await this.exportTaskRepo.count({
      where: { createdAt: Between(startDate, endDate) },
    });
    const failedExports = await this.exportTaskRepo.count({
      where: { createdAt: Between(startDate, endDate), status: 'failed' },
    });

    return {
      totalExports,
      failedExports,
      successRate: totalExports > 0 ? ((totalExports - failedExports) / totalExports) * 100 : 100,
      period: { start: startDate, end: endDate },
      granularity: granularity as any,
    };
  }

  async getRealTimeMetrics(metricsDto: RealTimeMetricsDto): Promise<RealTimeMetricsResponseDto> {
    const { metricNames, timeRange } = metricsDto;
    const metrics: Record<string, any> = {};

    for (const name of metricNames) {
      const key = `${this.DASHBOARD_CACHE_PREFIX}metrics:${name}`;
      const value = await this.redis.get(key);
      metrics[name] = value ? JSON.parse(value) : null;
    }

    return {
      metrics,
      timestamp: new Date(),
      timeRange,
    };
  }

  async createWidget(widgetDto: DashboardWidgetCreateDto, userId: string): Promise<DashboardWidgetResponseDto> {
    const widget: any = {
      ...widgetDto,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
    };

    const cacheKey = `${this.DASHBOARD_CACHE_PREFIX}widget:${userId}`;
    await this.redis.del(cacheKey);
    this.eventEmitter.emit('dashboard.widget.created', { widget, userId });

    return widget;
  }

  async getUserWidgets(userId: string): Promise<DashboardWidgetResponseDto[]> {
    const cacheKey = `${this.DASHBOARD_CACHE_PREFIX}widget:${userId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }
    return [];
  }

  async updateWidget(widgetId: string, userId: string, widgetDto: DashboardWidgetUpdateDto): Promise<DashboardWidgetResponseDto> {
    const cacheKey = `${this.DASHBOARD_CACHE_PREFIX}widget:${userId}:${widgetId}`;
    await this.redis.set(cacheKey, JSON.stringify(widgetDto), 'EX', 3600);

    const userCacheKey = `${this.DASHBOARD_CACHE_PREFIX}widget:${userId}`;
    await this.redis.del(userCacheKey);

    return widgetDto as any;
  }

  async deleteWidget(widgetId: string, userId: string): Promise<void> {
    const cacheKey = `${this.DASHBOARD_CACHE_PREFIX}widget:${userId}:${widgetId}`;
    await this.redis.del(cacheKey);

    const userCacheKey = `${this.DASHBOARD_CACHE_PREFIX}widget:${userId}`;
    await this.redis.del(userCacheKey);
  }

  async refreshWidget(widgetId: string, userId: string): Promise<DashboardWidgetResponseDto> {
    const cacheKey = `${this.DASHBOARD_CACHE_PREFIX}widget:${userId}:${widgetId}`;
    const cached = await this.redis.get(cacheKey);
    if (!cached) {
      throw new NotFoundException(`Widget ${widgetId} not found`);
    }
    return JSON.parse(cached);
  }

  async getExportQueueStatus(): Promise<any> {
    const pending = await this.exportTaskRepo.count({ where: { status: 'pending' } });
    const processing = await this.exportTaskRepo.count({ where: { status: 'processing' } });
    return { pending, processing };
  }

  async cleanupExportQueue(): Promise<any> {
    const threshold = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
    const expiredTasks = await this.exportTaskRepo.find({
      where: { createdAt: LessThan(threshold), status: 'expired' },
    });
    await this.exportTaskRepo.remove(expiredTasks);
    return { cleaned: expiredTasks.length };
  }

  async getSystemStats(): Promise<any> {
    const totalTasks = await this.exportTaskRepo.count();
    const activeViews = await this.materializedViewRepo.count({ where: { isActive: true } });
    return {
      totalExportTasks: totalTasks,
      activeMaterializedViews: activeViews,
      lastUpdated: new Date(),
    };
  }
}
