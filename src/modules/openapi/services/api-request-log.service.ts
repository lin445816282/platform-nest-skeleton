// @ts-nocheck

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThan } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { ApiRequestLog } from '../entities/api-request-log.entity';

// DTO
import { ApiStatsQueryDto, ApiStatsResponseDto } from '../dtos/openapi.dto';

@Injectable()
export class ApiRequestLogService {
  private readonly logger = new Logger(ApiRequestLogService.name);
  private readonly retentionDays = parseInt(process.env.API_LOG_RETENTION_DAYS || '30');

  constructor(
    @InjectRepository(ApiRequestLog)
    private readonly apiRequestLogRepository: Repository<ApiRequestLog>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async logRequest(
    apiKeyId: string,
    userId: string,
    endpoint: string,
    method: string,
    statusCode: number,
    requestHeaders: Record<string, string>,
    responseHeaders: Record<string, string>,
    requestBody: string,
    responseBody: string,
    queryParams: Record<string, any>,
    pathParams: Record<string, any>,
    clientIp: string,
    userAgent: string,
    referer: string,
    requestSize: number,
    responseSize: number,
    processingTimeMs: number,
    errorMessage: string,
    errorStack: string,
    idempotencyKey: string,
    signatureValid: boolean,
    rateLimitHit: boolean,
    cacheHit: boolean,
    tags: string[],
  ): Promise<ApiRequestLog> {
    try {
      const log = this.apiRequestLogRepository.create({
        apiKeyId,
        userId,
        endpoint,
        method,
        statusCode,
        requestHeaders,
        responseHeaders,
        requestBody,
        responseBody,
        queryParams,
        pathParams,
        clientIp,
        userAgent,
        referer,
        requestSize,
        responseSize,
        processingTimeMs,
        errorMessage,
        errorStack,
        idempotencyKey,
        signatureValid,
        rateLimitHit,
        cacheHit,
        tags,
      });

      log.sanitizeSensitiveData();

      const savedLog = await this.apiRequestLogRepository.save(log);

      this.eventEmitter.emit('api.request.logged', {
        logId: savedLog.id,
        endpoint,
        method,
        statusCode,
        processingTimeMs,
        clientIp,
      });

      await this.updateRealTimeStats(savedLog);

      return savedLog;
    } catch (error) {
      this.logger.error('API request validation failed', error.stack);
      throw error;
    }
  }

  private async updateRealTimeStats(log: ApiRequestLog): Promise<void> {
    try {
      const now = new Date();
      const minuteKey = `api_stats:minute:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${now.getHours()}-${now.getMinutes()}`;
      const hourKey = `api_stats:hour:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${now.getHours()}`;
      const dayKey = `api_stats:day:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

       await this.redis.hincrby(minuteKey, 'total_requests', 1);
      if (log.isError()) {
        await this.redis.hincrby(minuteKey, 'error_requests', 1);
      }
      await this.redis.hincrby(minuteKey, 'total_processing_time', log.processingTimeMs);
      await this.redis.expire(minuteKey, 300);

       await this.redis.hincrby(hourKey, 'total_requests', 1);
      if (log.isError()) {
        await this.redis.hincrby(hourKey, 'error_requests', 1);
      }
      await this.redis.hincrby(hourKey, 'total_processing_time', log.processingTimeMs);
      await this.redis.expire(hourKey, 3600 * 2);

      await this.redis.hincrby(dayKey, 'total_requests', 1);
      if (log.isError()) {
        await this.redis.hincrby(dayKey, 'error_requests', 1);
      }
      await this.redis.hincrby(dayKey, 'total_processing_time', log.processingTimeMs);
      await this.redis.expire(dayKey, 86400 * 2);
      const endpointKey = `api_stats:endpoint:${log.endpoint}:${log.method}`;
      await this.redis.hincrby(endpointKey, 'total_requests', 1);
      if (log.isError()) {
        await this.redis.hincrby(endpointKey, 'error_requests', 1);
      }
      await this.redis.hincrby(endpointKey, 'total_processing_time', log.processingTimeMs);
      await this.redis.expire(endpointKey, 86400);
      if (log.apiKeyId) {
        const apiKeyKey = `api_stats:api_key:${log.apiKeyId}`;
        await this.redis.hincrby(apiKeyKey, 'total_requests', 1);
        if (log.isError()) {
          await this.redis.hincrby(apiKeyKey, 'error_requests', 1);
        }
                await this.redis.expire(apiKeyKey, 86400); }

      if (log.userId) {
        const userKey = `api_stats:user:${log.userId}`;
        await this.redis.hincrby(userKey, 'total_requests', 1);
        if (log.isError()) {
          await this.redis.hincrby(userKey, 'error_requests', 1);
        }
                await this.redis.expire(userKey, 86400); }
    } catch (error) {
      this.logger.warn('API request warning', error.message);
    }
  }

  async getApiStats(queryDto: ApiStatsQueryDto): Promise<ApiStatsResponseDto> {
    try {
      const cacheKey = this.buildStatsCacheKey(queryDto);
      
       const cached = await this.redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const where: any = {
        createdAt: Between(
          new Date(queryDto.startDate),
          new Date(queryDto.endDate),
        ),
      };

      if (queryDto.apiKeyId) {
        where.apiKeyId = queryDto.apiKeyId;
      }

      if (queryDto.userId) {
        where.userId = queryDto.userId;
      }

      if (queryDto.endpoint) {
        where.endpoint = queryDto.endpoint;
      }

      if (queryDto.statusCode) {
        where.statusCode = queryDto.statusCode;
      }

      const logs = await this.apiRequestLogRepository.find({
        where,
        order: { createdAt: 'ASC' },
      });

      const stats = this.calculateStats(logs, queryDto);

      await this.redis.setex(
        cacheKey,
        this.getCacheTtl(queryDto.granularity),
        JSON.stringify(stats),
      );

      return stats;
    } catch (error) {
      this.logger.error('闁兼儳鍢茶ぐ鍢嘝I缂備胶鍠曢鍛婂緞鏉堫偉袝', error.stack);
      throw error;
    }
  }

  private buildStatsCacheKey(queryDto: ApiStatsQueryDto): string {
    const keyParts = [
      'api_stats',
      queryDto.startDate,
      queryDto.endDate,
      queryDto.granularity,
      queryDto.apiKeyId || 'all',
      queryDto.userId || 'all',
      queryDto.endpoint || 'all',
      queryDto.statusCode || 'all',
      queryDto.groupBy || 'none',
    ];
    
    return keyParts.join(':');
  }

  private getCacheTtl(granularity: string): number {
    switch (granularity) {
      case 'hour':
        return 300;
      case 'day':
        return 1800;
      case 'week':
        return 7200;
      case 'month':
        return 21600;
      default:
        return 1800;
    }
  }

  private calculateStats(
    logs: ApiRequestLog[],
    queryDto: ApiStatsQueryDto,
  ): ApiStatsResponseDto {
    if (logs.length === 0) {
      return this.getEmptyStats(queryDto);
    }

    const totalRequests = logs.length;
    const successRequests = logs.filter(log => !log.isError()).length;
    const failedRequests = totalRequests - successRequests;
    const processingTimes = logs.map(log => log.processingTimeMs);

    const avgResponseTime = processingTimes.reduce((a, b) => a + b, 0) / totalRequests;
    const sortedTimes = [...processingTimes].sort((a, b) => a - b);
    const p95Index = Math.floor(totalRequests * 0.95);
    const p99Index = Math.floor(totalRequests * 0.99);
    const p95ResponseTime = sortedTimes[p95Index] || 0;
    const p99ResponseTime = sortedTimes[p99Index] || 0;
    const maxResponseTime = Math.max(...processingTimes);

    const endpointStats = this.calculateEndpointStats(logs);
    const topEndpoints = endpointStats
      .sort((a, b) => b.requestCount - a.requestCount)
      .slice(0, 10);

    const apiKeyStats = this.calculateApiKeyStats(logs);
    const topApiKeys = apiKeyStats
      .sort((a, b) => b.requestCount - a.requestCount)
      .slice(0, 10);

    const errorDistribution = this.calculateErrorDistribution(logs);

    const timeSeries = this.calculateTimeSeries(logs, queryDto.granularity);

    return {
      timeRange: {
        start: queryDto.startDate,
        end: queryDto.endDate,
        granularity: queryDto.granularity,
      },
      totalRequests,
      successRequests,
      failedRequests,
      avgResponseTime,
      p95ResponseTime,
      p99ResponseTime,
      maxResponseTime,
      topEndpoints,
      topApiKeys,
      errorDistribution,
      timeSeries,
      generatedAt: new Date().toISOString(),
    };
  }

  private getEmptyStats(queryDto: ApiStatsQueryDto): ApiStatsResponseDto {
    return {
      timeRange: {
        start: queryDto.startDate,
        end: queryDto.endDate,
        granularity: queryDto.granularity,
      },
      totalRequests: 0,
      successRequests: 0,
      failedRequests: 0,
      avgResponseTime: 0,
      p95ResponseTime: 0,
      p99ResponseTime: 0,
      maxResponseTime: 0,
      topEndpoints: [],
      topApiKeys: [],
      errorDistribution: [],
      timeSeries: [],
      generatedAt: new Date().toISOString(),
    };
  }

  private calculateEndpointStats(logs: ApiRequestLog[]): Array<{
    endpoint: string;
    requestCount: number;
    successRate: number;
    avgResponseTime: number;
  }> {
    const endpointMap = new Map<string, {
      requestCount: number;
      successCount: number;
      totalResponseTime: number;
    }>();

    logs.forEach(log => {
      const key = `${log.endpoint}:${log.method}`;
      const stats = endpointMap.get(key) || {
        requestCount: 0,
        successCount: 0,
        totalResponseTime: 0,
      };

      stats.requestCount++;
      if (!log.isError()) {
        stats.successCount++;
      }
      stats.totalResponseTime += log.processingTimeMs;

      endpointMap.set(key, stats);
    });

    return Array.from(endpointMap.entries()).map(([endpoint, stats]) => ({
      endpoint,
      requestCount: stats.requestCount,
      successRate: stats.requestCount > 0 ? stats.successCount / stats.requestCount : 0,
      avgResponseTime: stats.requestCount > 0 ? stats.totalResponseTime / stats.requestCount : 0,
    }));
  }

  private calculateApiKeyStats(logs: ApiRequestLog[]): Array<{
    apiKeyId: string;
    apiKeyName: string;
    requestCount: number;
    successRate: number;
  }> {
    const apiKeyMap = new Map<string, {
      requestCount: number;
      successCount: number;
    }>();

    logs.forEach(log => {
      if (log.apiKeyId) {
        const stats = apiKeyMap.get(log.apiKeyId) || {
          requestCount: 0,
          successCount: 0,
        };

        stats.requestCount++;
        if (!log.isError()) {
          stats.successCount++;
        }

        apiKeyMap.set(log.apiKeyId, stats);
      }
    });

    return Array.from(apiKeyMap.entries()).map(([apiKeyId, stats]) => ({
      apiKeyId,
            apiKeyName: `API Key ${apiKeyId.substring(0, 8)}...`, requestCount: stats.requestCount,
      successRate: stats.requestCount > 0 ? stats.successCount / stats.requestCount : 0,
    }));
  }

  private calculateErrorDistribution(logs: ApiRequestLog[]): Array<{
    statusCode: number;
    count: number;
    percentage: number;
  }> {
    const errorMap = new Map<number, number>();

    logs.forEach(log => {
      if (log.isError()) {
        const count = errorMap.get(log.statusCode) || 0;
        errorMap.set(log.statusCode, count + 1);
      }
    });

    const totalErrors = Array.from(errorMap.values()).reduce((a, b) => a + b, 0);

    return Array.from(errorMap.entries())
      .map(([statusCode, count]) => ({
        statusCode,
        count,
        percentage: totalErrors > 0 ? count / totalErrors : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }

  private calculateTimeSeries(
    logs: ApiRequestLog[],
    granularity: string,
  ): Array<{
    timestamp: string;
    requestCount: number;
    successCount: number;
    avgResponseTime: number;
  }> {
    const timeMap = new Map<string, {
      requestCount: number;
      successCount: number;
      totalResponseTime: number;
    }>();

    logs.forEach(log => {
      const timestamp = this.getTimeBucket(log.createdAt, granularity);
      const stats = timeMap.get(timestamp) || {
        requestCount: 0,
        successCount: 0,
        totalResponseTime: 0,
      };

      stats.requestCount++;
      if (!log.isError()) {
        stats.successCount++;
      }
      stats.totalResponseTime += log.processingTimeMs;

      timeMap.set(timestamp, stats);
    });

    return Array.from(timeMap.entries())
      .map(([timestamp, stats]) => ({
        timestamp,
        requestCount: stats.requestCount,
        successCount: stats.successCount,
        avgResponseTime: stats.requestCount > 0 ? stats.totalResponseTime / stats.requestCount : 0,
      }))
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  private getTimeBucket(date: Date, granularity: string): string {
    const d = new Date(date);

    switch (granularity) {
      case 'hour':
        d.setMinutes(0, 0, 0);
        return d.toISOString();
      case 'day':
        d.setHours(0, 0, 0, 0);
        return d.toISOString();
      case 'week':
                d.setDate(d.getDate() - d.getDay()); d.setHours(0, 0, 0, 0);
        return d.toISOString();
      case 'month':
        d.setDate(1);
        d.setHours(0, 0, 0, 0);
        return d.toISOString();
      default:
        return d.toISOString();
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupExpiredLogs(): Promise<void> {
    try {
      this.logger.log('鐎殿喒鍋撳顔碱儐缁斿鎮堕崱姘辩畺闁哄牏鍠撳鎱塒I閻犲洭鏀遍惇浼村籍閵夈儳绠');

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.retentionDays);

      const expiredLogs = await this.apiRequestLogRepository.find({
        where: {
          createdAt: LessThan(cutoffDate),
        },
                take: 1000, });

      if (expiredLogs.length === 0) {
        this.logger.log('No expired logs to clean');
        return;
      }

      const ids = expiredLogs.map(log => log.id);
      await this.apiRequestLogRepository.delete(ids);

      const now = new Date();
      this.logger.log(`Cleaned ${expiredLogs.length} expired logs on ${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()} ${now.getHours()}:${now.getMinutes()}`);
      const minuteKey = `api_stats:minute:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${now.getHours()}:${now.getMinutes()}`;
      const hourKey = `api_stats:hour:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${now.getHours()}`;
      const dayKey = `api_stats:day:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

      const [minuteStats, hourStats, dayStats] = await Promise.all([
        this.redis.hgetall(minuteKey),
        this.redis.hgetall(hourKey),
        this.redis.hgetall(dayKey),
      ]);

      const endpointKeys = await this.redis.keys('api_stats:endpoint:*');
      const endpointStats = await Promise.all(
        endpointKeys.map(async key => {
          const stats = await this.redis.hgetall(key);
          const [, endpoint, method] = key.split(':');
          return {
            endpoint,
            requestCount: parseInt(stats.total_requests || '0'),
            errorCount: parseInt(stats.error_requests || '0'),
            totalProcessingTime: parseInt(stats.total_processing_time || '0'),
          };
        }),
      );

       const topEndpoints = endpointStats
        .map(stat => ({
          endpoint: stat.endpoint,
          method: stat.method,
          requestCount: stat.requestCount,
          errorRate: stat.requestCount > 0 ? stat.errorCount / stat.requestCount : 0,
          avgResponseTime: stat.requestCount > 0 ? stat.totalProcessingTime / stat.requestCount : 0,
        }))
        .sort((a, b) => b.requestCount - a.requestCount)
        .slice(0, 10);

      return {
        currentMinute: {
          totalRequests: parseInt(minuteStats.total_requests || '0'),
          errorRequests: parseInt(minuteStats.error_requests || '0'),
          avgResponseTime: minuteStats.total_requests && minuteStats.total_processing_time
            ? parseInt(minuteStats.total_processing_time) / parseInt(minuteStats.total_requests)
            : 0,
        },
        currentHour: {
          totalRequests: parseInt(hourStats.total_requests || '0'),
          errorRequests: parseInt(hourStats.error_requests || '0'),
          avgResponseTime: hourStats.total_requests && hourStats.total_processing_time
            ? parseInt(hourStats.total_processing_time) / parseInt(hourStats.total_requests)
            : 0,
        },
        currentDay: {
          totalRequests: parseInt(dayStats.total_requests || '0'),
          errorRequests: parseInt(dayStats.error_requests || '0'),
          avgResponseTime: dayStats.total_requests && dayStats.total_processing_time
            ? parseInt(dayStats.total_processing_time) / parseInt(dayStats.total_requests)
            : 0,
        },
        topEndpoints,
      };
    } catch (error) {
      this.logger.error('闁兼儳鍢茶ぐ鍥偓鍦仦濡炲倻绱掗悢娲诲悁濠㈡儼绮剧憴锟', error.stack);
      return {
        currentMinute: { totalRequests: 0, errorRequests: 0, avgResponseTime: 0 },
        currentHour: { totalRequests: 0, errorRequests: 0, avgResponseTime: 0 },
        currentDay: { totalRequests: 0, errorRequests: 0, avgResponseTime: 0 },
        topEndpoints: [],
      };
    }
  }

  async searchLogs(
    query: string,
    page: number = 1,
    size: number = 20,
    filters: {
      startDate?: string;
      endDate?: string;
      apiKeyId?: string;
      userId?: string;
      endpoint?: string;
      method?: string;
      statusCode?: number;
      minProcessingTime?: number;
      maxProcessingTime?: number;
      errorOnly?: boolean;
    } = {},
  ): Promise<{
    logs: ApiRequestLog[];
    total: number;
    page: number;
    size: number;
  }> {
    try {
      const skip = (page - 1) * size;
      const where: any = {};

       if (filters.startDate || filters.endDate) {
        where.createdAt = {};
        if (filters.startDate) {
          where.createdAt.$gte = new Date(filters.startDate);
        }
        if (filters.endDate) {
          where.createdAt.$lte = new Date(filters.endDate);
        }
      }

       if (filters.apiKeyId) where.apiKeyId = filters.apiKeyId;
      if (filters.userId) where.userId = filters.userId;
      if (filters.endpoint) where.endpoint = filters.endpoint;
      if (filters.method) where.method = filters.method;
      if (filters.statusCode) where.statusCode = filters.statusCode;
      if (filters.errorOnly) where.statusCode = { $gte: 400 };

       if (filters.minProcessingTime || filters.maxProcessingTime) {
        where.processingTimeMs = {};
        if (filters.minProcessingTime) {
          where.processingTimeMs.$gte = filters.minProcessingTime;
        }
        if (filters.maxProcessingTime) {
          where.processingTimeMs.$lte = filters.maxProcessingTime;
        }
      }

      const queryBuilder = this.apiRequestLogRepository
        .createQueryBuilder('log')
        .where(where)
        .orderBy('log.createdAt', 'DESC')
        .skip(skip)
        .take(size);

      if (query) {
        queryBuilder.andWhere(
          '(log.endpoint LIKE :query OR log.errorMessage LIKE :query OR log.clientIp LIKE :query OR log.userAgent LIKE :query)',
          { query: `%${query}%` },
        );
      }

      const [logs, total] = await queryBuilder.getManyAndCount();

      return {
        logs,
        total,
        page,
        size,
      };
    } catch (error) {
      this.logger.error('闁瑰吋绮庨崒藡PI閻犲洭鏀遍惇浼村籍閵夈儳绠跺鎯扮簿鐟欙拷', error.stack);
      throw error;
    }
  }

  async getLogDetail(logId: string): Promise<ApiRequestLog | null> {
    try {
      return await this.apiRequestLogRepository.findOne({
        where: { id: logId },
      });
    } catch (error) {
      this.logger.error('闁兼儳鍢茶ぐ鍥籍閵夈儳绠堕悹鍥烽檮閸庡繑寰勬潏顐バ', error.stack);
      throw error;
    }
  }

  async exportLogs(
    filters: {
      startDate: string;
      endDate: string;
      apiKeyId?: string;
      userId?: string;
      endpoint?: string;
      statusCode?: number;
    },
    format: 'csv' | 'json' = 'csv',
  ): Promise<string> {
    try {
      const where: any = {
        createdAt: Between(new Date(filters.startDate), new Date(filters.endDate)),
      };

      if (filters.apiKeyId) where.apiKeyId = filters.apiKeyId;
      if (filters.userId) where.userId = filters.userId;
      if (filters.endpoint) where.endpoint = filters.endpoint;
      if (filters.statusCode) where.statusCode = filters.statusCode;

      const logs = await this.apiRequestLogRepository.find({
        where,
        order: { createdAt: 'ASC' },
        take: 10000,
      });

      if (format === 'csv') {
        return this.convertLogsToCsv(logs);
      } else {
        return JSON.stringify(logs, null, 2);
      }
    } catch (error) {
      this.logger.error('閻庣數鍘ч崵顓㈠籍閵夈儳绠跺鎯扮簿鐟欙拷', error.stack);
      throw error;
    }
  }

  private convertLogsToCsv(logs: ApiRequestLog[]): string {
    const headers = [
      'timestamp',
      'endpoint',
      'method',
      'status_code',
      'processing_time_ms',
      'client_ip',
      'user_agent',
      'api_key_id',
      'user_id',
      'error_message',
      'rate_limit_hit',
      'cache_hit',
    ];

    const rows = logs.map(log => [
      log.createdAt.toISOString(),
      log.endpoint,
      log.method,
      log.statusCode,
      log.processingTimeMs,
      log.clientIp,
      log.userAgent || '',
      log.apiKeyId || '',
      log.userId || '',
      log.errorMessage || '',
      log.rateLimitHit ? 'true' : 'false',
      log.cacheHit ? 'true' : 'false',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    return csvContent;
  }

  async getPerformanceAnalysis(
    startDate: string,
    endDate: string,
  ): Promise<{
    slowEndpoints: Array<{
      endpoint: string;
      method: string;
      avgResponseTime: number;
      p95ResponseTime: number;
      requestCount: number;
    }>;
    errorEndpoints: Array<{
      endpoint: string;
      method: string;
      errorRate: number;
      errorCount: number;
      requestCount: number;
    }>;
    performanceTrend: Array<{
      date: string;
      avgResponseTime: number;
      errorRate: number;
      requestCount: number;
    }>;
  }> {
    try {
      const logs = await this.apiRequestLogRepository.find({
        where: {
          createdAt: Between(new Date(startDate), new Date(endDate)),
        },
        order: { createdAt: 'ASC' },
      });

       const endpointStats = this.calculateEndpointStats(logs);
      const slowEndpoints = endpointStats
                .filter(stat => stat.avgResponseTime > 1000) .sort((a, b) => b.avgResponseTime - a.avgResponseTime)
        .slice(0, 10);

      const errorEndpoints = endpointStats
        .filter(stat => stat.successRate < 0.95)
        .sort((a, b) => a.successRate - b.successRate)
        .slice(0, 10)
        .map(stat => ({
          endpoint: stat.endpoint.split(':')[0],
          method: stat.endpoint.split(':')[1],
          errorRate: 1 - stat.successRate,
          errorCount: Math.round(stat.requestCount * (1 - stat.successRate)),
          requestCount: stat.requestCount,
        }));

      const timeSeries = this.calculateTimeSeries(logs, 'day');
      const performanceTrend = timeSeries.map(series => ({
        date: series.timestamp,
        avgResponseTime: series.avgResponseTime,
        errorRate: series.requestCount > 0
          ? (series.requestCount - series.successCount) / series.requestCount
          : 0,
        requestCount: series.requestCount,
      }));

      return {
        slowEndpoints: slowEndpoints,
        errorEndpoints,
        performanceTrend,
      };
    } catch (error) {
      this.logger.error('闁兼儳鍢茶ぐ鍥箑瑜戦崗姗€宕氶崱妯尖偓鑺ュ緞鏉堫偉袝', error.stack);
      throw error;
    }
  }
}
