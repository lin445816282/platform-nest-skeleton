// @ts-nocheck

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';

import { ErrorCode } from '../entities/error-code.entity';

// DTO
import {
  ErrorCodeCreateDto,
  ErrorCodeResponseDto,
} from '../dtos/governance.dto';

@Injectable()
export class ErrorCodeService {
  private readonly logger = new Logger(ErrorCodeService.name);
  private readonly CACHE_TTL = 600;

  constructor(
    @InjectRepository(ErrorCode)
    private readonly errorCodeRepository: Repository<ErrorCode>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}


  async createErrorCode(
    userId: string,
    createDto: ErrorCodeCreateDto,
  ): Promise<ErrorCodeResponseDto> {
    try {
      const existingErrorCode = await this.errorCodeRepository.findOne({
        where: { code: createDto.code },
      });

      if (existingErrorCode) {
        throw new Error('errorCode.code');
      }
      this.eventEmitter.emit('error.code.created', {
        errorCodeId: errorCode.id,
        userId,
        code: errorCode.code,
        module: errorCode.module,
      });

      return this.mapToResponseDto(errorCode);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async getErrorCodes(
    page: number = 1,
    size: number = 20,
    filters: {
      search?: string;
      module?: string;
      severity?: string;
      category?: string;
      status?: string;
      isActive?: boolean;
    } = {},
  ): Promise<{ errorCodes: ErrorCodeResponseDto[]; total: number }> {
    try {
      const skip = (page - 1) * size;
      const where: any = {};

      if (filters.search) {
        where.$or = [
          { code: { $like: `%${filters.search}%` } },
          { message: { $like: `%${filters.search}%` } },
          { description: { $like: `%${filters.search}%` } },
        ];
      }

      if (filters.module) {
        where.module = filters.module;
      }

      if (filters.severity) {
        where.severity = filters.severity;
      }

      if (filters.category) {
        where.category = filters.category;
      }

      if (filters.status) {
        where.status = filters.status;
      }

      if (filters.isActive !== undefined) {
        where.isActive = filters.isActive;
      }

      const [errorCodes, total] = await this.errorCodeRepository.findAndCount({
        where,
        order: { createdAt: 'DESC' },
        skip,
        take: size,
      });

      const errorCodeResponses = errorCodes.map(code => this.mapToResponseDto(code));

      return {
        errorCodes: errorCodeResponses,
        total,
      };
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async getErrorCodeDetail(
    errorCodeId: string,
  ): Promise<ErrorCodeResponseDto | null> {
    try {
      const errorCode = await this.errorCodeRepository.findOne({
        where: { id: errorCodeId },
      });

      if (!errorCode) {
        return null;
      }

      return this.mapToResponseDto(errorCode);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async getErrorCodeByCode(
    code: string,
  ): Promise<ErrorCodeResponseDto | null> {
    try {
      const cacheKey = `error_code:${code}`;
      
      const cachedResult = await this.redis.get(cacheKey);
      if (cachedResult) {
        return JSON.parse(cachedResult);
      }

      const errorCode = await this.errorCodeRepository.findOne({
        where: { code, isActive: true },
      });

      if (!errorCode) {
        return null;
      }

      const result = this.mapToResponseDto(errorCode);

      await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(result));

      return result;
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async updateErrorCode(
    userId: string,
    errorCodeId: string,
    updates: Partial<ErrorCode>,
    reason?: string,
  ): Promise<ErrorCodeResponseDto> {
    try {
      const errorCode = await this.errorCodeRepository.findOne({
        where: { id: errorCodeId },
      });

      if (!errorCode) {
        throw new Error('Operation failed');
      }

      const changes = this.getChanges(errorCode, updates);

      Object.assign(errorCode, updates);
      errorCode.updatedAt = new Date();
      errorCode.updatedBy = userId;

      if (!errorCode.auditLog) {
        errorCode.auditLog = [];
      }

      errorCode.auditLog.push({
        action: 'update',
        userId,
        timestamp: new Date(),
        changes,
        notes: reason,
      });

      await this.errorCodeRepository.save(errorCode);

      await this.redis.del(`error_code:${errorCode.code}`);

      this.eventEmitter.emit('error.code.updated', {
        errorCodeId: errorCode.id,
        userId,
        code: errorCode.code,
        changes,
        reason,
      });

      return this.mapToResponseDto(errorCode);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async recordErrorOccurrence(
    code: string,
    context: {
      userId?: string;
      endpoint?: string;
      parameters?: Record<string, any>;
      errorDetails?: any;
    } = {},
  ): Promise<void> {
    try {
      const errorCode = await this.errorCodeRepository.findOne({
        where: { code, isActive: true },
      });

      if (!errorCode) {
        this.logger.warn(`${code}`);
        return;
      }

      errorCode.occurrenceCount = (errorCode.occurrenceCount || 0) + 1;
      
      if (!errorCode.firstOccurredAt) {
        errorCode.firstOccurredAt = new Date();
      }
      
      errorCode.lastOccurredAt = new Date();

      if (!errorCode.occurrenceStats) {
        errorCode.occurrenceStats = {
          totalOccurrences: 0,
          occurrencesByHour: {},
          occurrencesByDay: {},
          occurrencesByUser: {},
          occurrencesByEndpoint: {},
        };
      }

      errorCode.occurrenceStats.totalOccurrences++;

      const hourKey = new Date().toISOString().slice(0, 13);
      errorCode.occurrenceStats.occurrencesByHour[hourKey] = 
        (errorCode.occurrenceStats.occurrencesByHour[hourKey] || 0) + 1;

      const dayKey = new Date().toISOString().slice(0, 10);
      errorCode.occurrenceStats.occurrencesByDay[dayKey] = 
        (errorCode.occurrenceStats.occurrencesByDay[dayKey] || 0) + 1;

      if (context.userId) {
        errorCode.occurrenceStats.occurrencesByUser[context.userId] = 
          (errorCode.occurrenceStats.occurrencesByUser[context.userId] || 0) + 1;
      }

      if (context.endpoint) {
        errorCode.occurrenceStats.occurrencesByEndpoint[context.endpoint] = 
          (errorCode.occurrenceStats.occurrencesByEndpoint[context.endpoint] || 0) + 1;
      }

      await this.errorCodeRepository.save(errorCode);

      await this.checkAndSendNotifications(errorCode, context);

      this.eventEmitter.emit('error.code.occurred', {
        errorCodeId: errorCode.id,
        code: errorCode.code,
        context,
        timestamp: new Date(),
      });
    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }


  async resolveErrorCode(
    userId: string,
    errorCodeId: string,
    resolution: {
      resolutionNotes?: string;
      fixVersion?: string;
      workaround?: string;
    },
  ): Promise<ErrorCodeResponseDto> {
    try {
      const errorCode = await this.errorCodeRepository.findOne({
        where: { id: errorCodeId },
      });

      if (!errorCode) {
        throw new Error('Operation failed');
      }

      errorCode.resolution = {
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy: userId,
        resolutionNotes: resolution.resolutionNotes,
        fixVersion: resolution.fixVersion,
        workaround: resolution.workaround,
      };

      errorCode.status = 'resolved';
      errorCode.updatedAt = new Date();
      errorCode.updatedBy = userId;

      if (!errorCode.auditLog) {
        errorCode.auditLog = [];
      }

      errorCode.auditLog.push({
        action: 'resolve',
        userId,
        timestamp: new Date(),
        changes: resolution,
      });

      await this.errorCodeRepository.save(errorCode);

      this.eventEmitter.emit('error.code.resolved', {
        errorCodeId: errorCode.id,
        userId,
        code: errorCode.code,
        resolution,
      });

      return this.mapToResponseDto(errorCode);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async closeErrorCode(
    userId: string,
    errorCodeId: string,
    notes?: string,
  ): Promise<ErrorCodeResponseDto> {
    try {
      const errorCode = await this.errorCodeRepository.findOne({
        where: { id: errorCodeId },
      });

      if (!errorCode) {
        throw new Error('Operation failed');
      }

      errorCode.status = 'closed';
      errorCode.updatedAt = new Date();
      errorCode.updatedBy = userId;

      if (!errorCode.auditLog) {
        errorCode.auditLog = [];
      }

      errorCode.auditLog.push({
        action: 'close',
        userId,
        timestamp: new Date(),
        notes,
      });

      await this.errorCodeRepository.save(errorCode);

      this.eventEmitter.emit('error.code.closed', {
        errorCodeId: errorCode.id,
        userId,
        code: errorCode.code,
        notes,
      });

      return this.mapToResponseDto(errorCode);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async reopenErrorCode(
    userId: string,
    errorCodeId: string,
    reason?: string,
  ): Promise<ErrorCodeResponseDto> {
    try {
      const errorCode = await this.errorCodeRepository.findOne({
        where: { id: errorCodeId },
      });

      if (!errorCode) {
        throw new Error('Operation failed');
      }

      errorCode.status = 'open';
      if (errorCode.resolution) {
        errorCode.resolution.isResolved = false;
      }
      errorCode.updatedAt = new Date();
      errorCode.updatedBy = userId;

      if (!errorCode.auditLog) {
        errorCode.auditLog = [];
      }

      errorCode.auditLog.push({
        action: 'reopen',
        userId,
        timestamp: new Date(),
        notes: reason,
      });

      await this.errorCodeRepository.save(errorCode);

      this.eventEmitter.emit('error.code.reopened', {
        errorCodeId: errorCode.id,
        userId,
        code: errorCode.code,
        reason,
      });

      return this.mapToResponseDto(errorCode);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  @Cron(CronExpression.EVERY_HOUR)
  async checkErrorTrends(): Promise<void> {
    try {
      this.logger.log('Operation');

      const errorCodes = await this.errorCodeRepository.find({
        where: { isActive: true },
      });

      for (const errorCode of errorCodes) {
        try {
          await this.analyzeErrorTrend(errorCode);
        } catch (error) {
          this.logger.error(`${errorCode.code}`, error.stack);
        }
      }

      this.logger.log('Operation');
    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupOldErrorStats(): Promise<void> {
    try {
      this.logger.log('Operation');

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const errorCodes = await this.errorCodeRepository.find();

      for (const errorCode of errorCodes) {
        if (errorCode.occurrenceStats) {
          for (const hourKey in errorCode.occurrenceStats.occurrencesByHour) {
            const hourDate = new Date(hourKey);
            if (hourDate < thirtyDaysAgo) {
              delete errorCode.occurrenceStats.occurrencesByHour[hourKey];
            }
          }

          const ninetyDaysAgo = new Date();
          ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
          
          for (const dayKey in errorCode.occurrenceStats.occurrencesByDay) {
            const dayDate = new Date(dayKey);
            if (dayDate < ninetyDaysAgo) {
              delete errorCode.occurrenceStats.occurrencesByDay[dayKey];
            }
          }

          await this.errorCodeRepository.save(errorCode);
        }
      }

      this.logger.log('Operation');
    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }


  private async checkAndSendNotifications(
    errorCode: ErrorCode,
    context: any,
  ): Promise<void> {
    try {
      if (!errorCode.notifications) {
        return;
      }

      const notifications = errorCode.notifications;

      if (notifications.onOccurrence) {
        for (const notification of notifications.onOccurrence) {
          if (notification.threshold && errorCode.occurrenceCount >= notification.threshold) {
            await this.sendNotification(notification, {
              errorCode: errorCode.code,
              errorMessage: errorCode.message,
              occurrenceCount: errorCode.occurrenceCount,
              threshold: notification.threshold,
              context,
              timestamp: new Date().toISOString(),
            });
          }
        }
      }

      if (notifications.onTrend && errorCode.monitoring) {
        const monitoring = errorCode.monitoring;
        if (monitoring.alertThreshold && monitoring.alertWindow) {
          const recentOccurrences = this.getRecentOccurrences(errorCode, monitoring.alertWindow);
          if (recentOccurrences >= monitoring.alertThreshold) {
            for (const notification of notifications.onTrend) {
              await this.sendNotification(notification, {
                errorCode: errorCode.code,
                errorMessage: errorCode.message,
                recentOccurrences,
                threshold: monitoring.alertThreshold,
                window: monitoring.alertWindow,
                context,
                timestamp: new Date().toISOString(),
              });
            }
          }
        }
      }
    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }

  private async analyzeErrorTrend(errorCode: ErrorCode): Promise<void> {
    try {
      if (!errorCode.occurrenceStats || !errorCode.monitoring) {
        return;
      }

      const monitoring = errorCode.monitoring;
      if (!monitoring.alertThreshold || !monitoring.alertWindow) {
        return;
      }

      const recentOccurrences = this.getRecentOccurrences(errorCode, monitoring.alertWindow);
      
      if (recentOccurrences >= monitoring.alertThreshold) {
        if (monitoring.autoMitigation && monitoring.mitigationAction) {
          await this.executeMitigationAction(errorCode, monitoring.mitigationAction);
        }

        if (errorCode.status !== 'investigating') {
          errorCode.status = 'investigating';
          errorCode.updatedAt = new Date();
          errorCode.updatedBy = 'system';
          await this.errorCodeRepository.save(errorCode);
        }
      }
    } catch (error) {
      this.logger.error(`${errorCode.code}`, error.stack);
    }
  }

  private getRecentOccurrences(errorCode: ErrorCode, windowMinutes: number): number {
    if (!errorCode.occurrenceStats?.occurrencesByHour) {
      return 0;
    }

    const now = new Date();
    const windowStart = new Date(now.getTime() - windowMinutes * 60 * 1000);
    
    let total = 0;
    for (const [hourKey, count] of Object.entries(errorCode.occurrenceStats.occurrencesByHour)) {
      const hourDate = new Date(hourKey);
      if (hourDate >= windowStart) {
        total += count;
      }
    }
    
    return total;
  }

  private async executeMitigationAction(
    errorCode: ErrorCode,
    action: string,
  ): Promise<void> {
    try {
      this.logger.log(`Error: action errorCode.code`);

    } catch (error) {
      this.logger.error(`${action}`, error.stack);
    }
  }

  private async sendNotification(
    notification: any,
    data: any,
  ): Promise<void> {
    try {
      this.logger.log(`Error: notification.type notification.target`, data);

    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }

  private getChanges(oldObj: any, newObj: any): Record<string, any> {
    const changes: Record<string, any> = {};
    
    for (const key in newObj) {
      if (oldObj[key] !== newObj[key]) {
        changes[key] = {
          old: oldObj[key],
          new: newObj[key],
        };
      }
    }
    
    return changes;
  }

  private mapToResponseDto(errorCode: ErrorCode): ErrorCodeResponseDto {
    return {
      id: errorCode.id,
      code: errorCode.code,
      message: errorCode.message,
      description: errorCode.description,
      module: errorCode.module,
      severity: errorCode.severity,
      category: errorCode.category,
      httpStatusCode: errorCode.httpStatusCode,
      isActive: errorCode.isActive,
      isRetryable: errorCode.isRetryable,
      retryDelay: errorCode.retryDelay,
      maxRetries: errorCode.maxRetries,
      metadata: errorCode.metadata,
      translations: errorCode.translations,
      parameters: errorCode.parameters,
      examples: errorCode.examples,
      relatedErrors: errorCode.relatedErrors,
      notifications: errorCode.notifications,
      monitoring: errorCode.monitoring,
      occurrenceCount: errorCode.occurrenceCount,
      firstOccurredAt: errorCode.firstOccurredAt,
      lastOccurredAt: errorCode.lastOccurredAt,
      occurrenceStats: errorCode.occurrenceStats,
      resolution: errorCode.resolution,
      status: errorCode.status,
      auditLog: errorCode.auditLog,
      createdAt: errorCode.createdAt,
      updatedAt: errorCode.updatedAt,
      createdBy: errorCode.createdBy,
      updatedBy: errorCode.updatedBy,
    };
  }
}
