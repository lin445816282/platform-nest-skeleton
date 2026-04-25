// @ts-nocheck

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';

import { ApiVersion } from '../entities/api-version.entity';

// DTO
import {
  ApiVersionCreateDto,
  ApiVersionResponseDto,
} from '../dtos/governance.dto';

@Injectable()
export class ApiVersionService {
  private readonly logger = new Logger(ApiVersionService.name);
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(ApiVersion)
    private readonly apiVersionRepository: Repository<ApiVersion>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}


  private async updateVersionAdoption(): Promise<void> {
    try {
      const allVersions = await this.apiVersionRepository.find({
        where: { isActive: true },
        order: { createdAt: 'DESC' },
      });

      if (allVersions.length < 2) {
        return;
      }

      const currentVersion = allVersions[0];
      const previousVersion = allVersions[1];

      const currentRequests = currentVersion.usageStats?.totalRequests || 0;
      const previousRequests = previousVersion.usageStats?.totalRequests || 0;
      const totalRequests = currentRequests + previousRequests;

      const adoptionRate = totalRequests > 0 ? currentRequests / totalRequests : 0;

      if (currentVersion.monitoring) {
        currentVersion.monitoring.versionAdoption = {
          currentVersionUsers: currentRequests,
          previousVersionUsers: previousRequests,
          adoptionRate,
        };

        await this.apiVersionRepository.save(currentVersion);
      }
    } catch (error) {
      this.logger.error('鏇存柊鐗堟湰閲囩敤鐜囧け璐�', error.stack);
    }
  }

  private async sendDeprecationNotifications(
    apiVersion: ApiVersion,
    reason?: string,
  ): Promise<void> {
    try {
      if (!apiVersion.notifications?.onDeprecation) {
        return;
      }

      for (const notification of apiVersion.notifications.onDeprecation) {
        await this.sendNotification(notification, {
          apiVersion: apiVersion.version,
          apiName: apiVersion.name,
          deprecationDate: apiVersion.deprecationDate,
          reason,
          daysBefore: notification.daysBefore,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      this.logger.error('鍙戦€佸簾寮冮€氱煡澶辫触', error.stack);
    }
  }

  private async sendRetirementNotifications(
    apiVersion: ApiVersion,
    reason?: string,
  ): Promise<void> {
    try {
      if (!apiVersion.notifications?.onRetirement) {
        return;
      }

      for (const notification of apiVersion.notifications.onRetirement) {
        await this.sendNotification(notification, {
          apiVersion: apiVersion.version,
          apiName: apiVersion.name,
          retirementDate: apiVersion.retirementDate,
          reason,
          daysBefore: notification.daysBefore,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      this.logger.error('鍙戦€侀€€褰归€氱煡澶辫触', error.stack);
    }
  }

  private async sendNotification(
    notification: any,
    data: any,
  ): Promise<void> {
    try {
      this.logger.log(`鍙戦€丄PI鐗堟湰閫氱煡: ${notification.type} -> ${notification.target}`, data);

    } catch (error) {
      this.logger.error('鍙戦€侀€氱煡澶辫触', error.stack);
    }
  }

  private isValidVersionFormat(version: string): boolean {
    const semverRegex = /^\d+\.\d+\.\d+(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?(\+[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;
    return semverRegex.test(version);
  }

  private async clearApiVersionCache(apiVersion: ApiVersion): Promise<void> {
    await Promise.all([
      this.redis.del(`api_version:${apiVersion.version}`),
      this.redis.del('api_version:default'),
    ]);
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

  private mapToResponseDto(apiVersion: ApiVersion): ApiVersionResponseDto {
    return {
      id: apiVersion.id,
      version: apiVersion.version,
      name: apiVersion.name,
      description: apiVersion.description,
      status: apiVersion.status,
      releaseDate: apiVersion.releaseDate,
      deprecationDate: apiVersion.deprecationDate,
      retirementDate: apiVersion.retirementDate,
      changelog: apiVersion.changelog,
      endpoints: apiVersion.endpoints,
      breakingChanges: apiVersion.breakingChanges,
      migrationGuide: apiVersion.migrationGuide,
      compatibility: apiVersion.compatibility,
      documentation: apiVersion.documentation,
      notifications: apiVersion.notifications,
      usageStats: apiVersion.usageStats,
      monitoring: apiVersion.monitoring,
      rolloutStrategy: apiVersion.rolloutStrategy,
      isActive: apiVersion.isActive,
      isDefault: apiVersion.isDefault,
      metadata: apiVersion.metadata,
      auditLog: apiVersion.auditLog,
      createdAt: apiVersion.createdAt,
      updatedAt: apiVersion.updatedAt,
      createdBy: apiVersion.createdBy,
      updatedBy: apiVersion.updatedBy,
    };
  }
}