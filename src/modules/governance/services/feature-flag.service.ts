// @ts-nocheck

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';

import { FeatureFlag } from '../entities/feature-flag.entity';

// DTO
import {
  FeatureFlagCreateDto,
  FeatureFlagResponseDto,
  FeatureFlagCheckDto,
  FeatureFlagCheckResponseDto,
} from '../dtos/governance.dto';

@Injectable()
export class FeatureFlagService {
  private readonly logger = new Logger(FeatureFlagService.name);
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(FeatureFlag)
    private readonly featureFlagRepository: Repository<FeatureFlag>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}


  async createFeatureFlag(
    userId: string,
    createDto: FeatureFlagCreateDto,
  ): Promise<FeatureFlagResponseDto> {
    try {
      const existingFlag = await this.featureFlagRepository.findOne({
        where: { name: createDto.name },
      });

      if (existingFlag) {
        throw new Error('featureFlag.name');
      }
      this.eventEmitter.emit('feature.flag.created', {
        featureFlagId: featureFlag.id,
        userId,
        name: featureFlag.name,
      });

      return this.mapToResponseDto(featureFlag);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async getFeatureFlags(
    page: number = 1,
    size: number = 20,
    filters: {
      search?: string;
      isEnabled?: boolean;
      isActive?: boolean;
      stability?: string;
      impactLevel?: string;
    } = {},
  ): Promise<{ featureFlags: FeatureFlagResponseDto[]; total: number }> {
    try {
      const skip = (page - 1) * size;
      const where: any = {};

      if (filters.search) {
        where.name = { $like: `%${filters.search}%` };
      }

      if (filters.isEnabled !== undefined) {
        where.isEnabled = filters.isEnabled;
      }

      if (filters.isActive !== undefined) {
        where.isActive = filters.isActive;
      }

      if (filters.stability) {
        where.stability = filters.stability;
      }

      if (filters.impactLevel) {
        where.impactLevel = filters.impactLevel;
      }

      const [featureFlags, total] = await this.featureFlagRepository.findAndCount({
        where,
        order: { createdAt: 'DESC' },
        skip,
        take: size,
      });

      const featureFlagResponses = featureFlags.map(flag => this.mapToResponseDto(flag));

      return {
        featureFlags: featureFlagResponses,
        total,
      };
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async getFeatureFlagDetail(
    featureFlagId: string,
  ): Promise<FeatureFlagResponseDto | null> {
    try {
      const featureFlag = await this.featureFlagRepository.findOne({
        where: { id: featureFlagId },
      });

      if (!featureFlag) {
        return null;
      }

      return this.mapToResponseDto(featureFlag);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async updateFeatureFlag(
    userId: string,
    featureFlagId: string,
    updates: Partial<FeatureFlag>,
  ): Promise<FeatureFlagResponseDto> {
    try {
      const featureFlag = await this.featureFlagRepository.findOne({
        where: { id: featureFlagId },
      });

      if (!featureFlag) {
        throw new Error('Operation failed');
      }

      const changes = this.getChanges(featureFlag, updates);

      Object.assign(featureFlag, updates);
      featureFlag.updatedAt = new Date();
      featureFlag.updatedBy = userId;

      if (!featureFlag.auditLog) {
        featureFlag.auditLog = [];
      }

      featureFlag.auditLog.push({
        action: 'update',
        userId,
        timestamp: new Date(),
        changes,
      });

      await this.featureFlagRepository.save(featureFlag);

      await this.redis.del(`feature_flag:${featureFlag.name}`);

      this.eventEmitter.emit('feature.flag.updated', {
        featureFlagId: featureFlag.id,
        userId,
        changes,
      });

      return this.mapToResponseDto(featureFlag);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async enableFeatureFlag(
    userId: string,
    featureFlagId: string,
    reason?: string,
  ): Promise<FeatureFlagResponseDto> {
    try {
      const featureFlag = await this.featureFlagRepository.findOne({
        where: { id: featureFlagId },
      });

      if (!featureFlag) {
        throw new Error('Operation failed');
      }

      if (featureFlag.isEnabled) {
        throw new Error('Operation failed');
      }

      if (featureFlag.dependencies) {
        for (const dependency of featureFlag.dependencies) {
          const depFlag = await this.featureFlagRepository.findOne({
            where: { id: dependency.featureFlagId },
          });

          if (!depFlag) {
            throw new Error('Required feature flag dependency not found: ' + dependency.featureFlagId);
          }
        }
      }

      featureFlag.isEnabled = true;
      featureFlag.enabledAt = new Date();
      featureFlag.enabledBy = userId;
      featureFlag.auditLog.push({
        action: 'enable',
        userId,
        timestamp: new Date(),
        reason,
      });

      await this.featureFlagRepository.save(featureFlag);

      await this.redis.del(`feature_flag:${featureFlag.name}`);

      this.eventEmitter.emit('feature.flag.enabled', {
        featureFlagId: featureFlag.id,
        userId,
        reason,
      });

      return this.mapToResponseDto(featureFlag);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async disableFeatureFlag(
    userId: string,
    featureFlagId: string,
    reason?: string,
  ): Promise<FeatureFlagResponseDto> {
    try {
      const featureFlag = await this.featureFlagRepository.findOne({
        where: { id: featureFlagId },
      });

      if (!featureFlag) {
        throw new Error('Operation failed');
      }

      if (!featureFlag.isEnabled) {
        throw new Error('Operation failed');
      }

      featureFlag.isEnabled = false;
      featureFlag.disabledAt = new Date();
      featureFlag.updatedAt = new Date();
      featureFlag.updatedBy = userId;

      if (!featureFlag.auditLog) {
        featureFlag.auditLog = [];
      }

      featureFlag.auditLog.push({
        action: 'disable',
        userId,
        timestamp: new Date(),
        reason,
      });

      await this.featureFlagRepository.save(featureFlag);

      await this.redis.del(`feature_flag:${featureFlag.name}`);

      this.eventEmitter.emit('feature.flag.disabled', {
        featureFlagId: featureFlag.id,
        userId,
        reason,
      });

      return this.mapToResponseDto(featureFlag);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async checkFeatureFlag(
    checkDto: FeatureFlagCheckDto,
  ): Promise<FeatureFlagCheckResponseDto> {
    try {
      const cacheKey = `feature_flag:${checkDto.name}`;
      
      const cachedResult = await this.redis.get(cacheKey);
      if (cachedResult) {
        return JSON.parse(cachedResult);
      }

      const featureFlag = await this.featureFlagRepository.findOne({
        where: { name: checkDto.name, isActive: true },
      });

      if (!featureFlag) {
        const result: FeatureFlagCheckResponseDto = {
          enabled: false,
          reason: 'Operation',
          checkedAt: new Date(),
        };

        await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(result));
        return result;
      }

      if (!featureFlag.isEnabled) {
        const result: FeatureFlagCheckResponseDto = {
          enabled: false,
          reason: 'Operation',
          featureFlag: this.mapToResponseDto(featureFlag),
          checkedAt: new Date(),
        };

        await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(result));
        return result;
      }

      let enabled = true;
      let matchedRule: any = null;
      let reason = '';

      if (featureFlag.rolloutConfig) {
        const config = featureFlag.rolloutConfig;
        
        if (config.percentage !== undefined) {
          const hash = this.hashString(checkDto.userId || checkDto.ipAddress || 'anonymous');
          const percentage = hash % 100;
          if (percentage >= config.percentage) {
            enabled = false;
            reason = `Error: percentage config.percentage`;
          } else {
            matchedRule = { type: 'percentage', percentage: config.percentage };
          }
        }

        if (enabled && config.userIds && checkDto.userId) {
          if (config.userIds.includes(checkDto.userId)) {
            matchedRule = { type: 'user_whitelist', userId: checkDto.userId };
          } else {
            enabled = false;
            reason = 'Operation';
          }
        }

        if (enabled && config.ipWhitelist && checkDto.ipAddress) {
          if (this.isIpInWhitelist(checkDto.ipAddress, config.ipWhitelist)) {
            matchedRule = { type: 'ip_whitelist', ip: checkDto.ipAddress };
          } else {
            enabled = false;
            reason = 'IP         ';
          }
        }

        if (enabled && config.userAgentWhitelist && checkDto.userAgent) {
          if (this.matchesUserAgent(checkDto.userAgent, config.userAgentWhitelist)) {
            matchedRule = { type: 'user_agent_whitelist', userAgent: checkDto.userAgent };
          } else {
            enabled = false;
            reason = 'User-Agent         ';
          }
        }

        if (enabled && config.environment && checkDto.environment) {
          if (config.environment.includes(checkDto.environment)) {
            matchedRule = { type: 'environment', environment: checkDto.environment };
          } else {
            enabled = false;
            reason = 'Operation';
          }
        }

        if (enabled && config.customRules && checkDto.customAttributes) {
          for (const rule of config.customRules) {
            if (this.evaluateCustomRule(rule, checkDto.customAttributes)) {
              matchedRule = { type: 'custom_rule', rule };
              break;
            }
          }
          if (!matchedRule && config.customRules.length > 0) {
            enabled = false;
            reason = 'Operation';
          }
        }
      }

      await this.updateUsageStats(featureFlag, enabled);

      const result: FeatureFlagCheckResponseDto = {
        enabled,
        reason: enabled ? 'Operation' : reason,
        featureFlag: this.mapToResponseDto(featureFlag),
        matchedRule,
        checkedAt: new Date(),
      };

      await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(result));

      return result;
    } catch (error) {
      this.logger.error('Operation', error.stack);
      return {
        enabled: false,
        reason: 'Operation',
        checkedAt: new Date(),
      };
    }
  }


  @Cron(CronExpression.EVERY_HOUR)
  async processScheduledFeatureFlags(): Promise<void> {
    try {
      this.logger.log('Operation');

      const now = new Date();

      const flagsToEnable = await this.featureFlagRepository.find({
        where: {
          isEnabled: false,
          scheduledEnableAt: { $lte: now },
          enablementType: 'scheduled',
        },
      });

      for (const flag of flagsToEnable) {
        try {
          await this.enableFeatureFlag('system', flag.id, 'Operation');
          this.logger.log(`${flag.name}`);
        } catch (error) {
          this.logger.error(`${flag.name}`, error.stack);
        }
      }

      const flagsToDisable = await this.featureFlagRepository.find({
        where: {
          isEnabled: true,
          scheduledDisableAt: { $lte: now },
          enablementType: 'scheduled',
        },
      });

      for (const flag of flagsToDisable) {
        try {
          await this.disableFeatureFlag('system', flag.id, 'Operation');
          this.logger.log(`${flag.name}`);
        } catch (error) {
          this.logger.error(`${flag.name}`, error.stack);
        }
      }

      this.logger.log('Operation');
    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }


  private mapToResponseDto(featureFlag: FeatureFlag): FeatureFlagResponseDto {
    return {
      id: featureFlag.id,
      name: featureFlag.name,
      description: featureFlag.description,
      isEnabled: featureFlag.isEnabled,
      isActive: featureFlag.isActive,
      rolloutConfig: featureFlag.rolloutConfig,
      metadata: featureFlag.metadata,
      enabledAt: featureFlag.enabledAt,
      disabledAt: featureFlag.disabledAt,
      scheduledEnableAt: featureFlag.scheduledEnableAt,
      scheduledDisableAt: featureFlag.scheduledDisableAt,
      enablementType: featureFlag.enablementType,
      usageCount: featureFlag.usageCount,
      lastUsedAt: featureFlag.lastUsedAt,
      usageStats: featureFlag.usageStats,
      stability: featureFlag.stability,
      impactLevel: featureFlag.impactLevel,
      dependencies: featureFlag.dependencies,
      notifications: featureFlag.notifications,
      auditLog: featureFlag.auditLog,
      createdAt: featureFlag.createdAt,
      updatedAt: featureFlag.updatedAt,
      createdBy: featureFlag.createdBy,
      updatedBy: featureFlag.updatedBy,
    };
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

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  private isIpInWhitelist(ip: string, whitelist: string[]): boolean {
    for (const pattern of whitelist) {
      if (pattern.includes('/')) {
        if (this.isIpInCidr(ip, pattern)) {
          return true;
        }
      } else if (pattern.includes('-')) {
        if (this.isIpInRange(ip, pattern)) {
          return true;
        }
      } else if (ip === pattern) {
        return true;
      }
    }
    return false;
  }

  private isIpInCidr(ip: string, cidr: string): boolean {
    const [network, prefix] = cidr.split('/');
    const prefixLength = parseInt(prefix);
    
    const ipParts = ip.split('.').map(Number);
    const networkParts = network.split('.').map(Number);
    
    for (let i = 0; i < Math.floor(prefixLength / 8); i++) {
      if (ipParts[i] !== networkParts[i]) {
        return false;
      }
    }
    
    return true;
  }

  private isIpInRange(ip: string, range: string): boolean {
    const [start, end] = range.split('-').map(ip => ip.trim());
    const ipNum = this.ipToNumber(ip);
    const startNum = this.ipToNumber(start);
    const endNum = this.ipToNumber(end);
    
    return ipNum >= startNum && ipNum <= endNum;
  }

  private ipToNumber(ip: string): number {
    const parts = ip.split('.').map(Number);
    return (parts[0] << 24) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
  }

  private matchesUserAgent(userAgent: string, patterns: string[]): boolean {
    for (const pattern of patterns) {
      if (pattern.includes('*')) {
        const regex = new RegExp(pattern.replace(/\*/g, '.*'));
        if (regex.test(userAgent)) {
          return true;
        }
      } else if (userAgent.includes(pattern)) {
        return true;
      }
    }
    return false;
  }

  private evaluateCustomRule(rule: any, attributes: Record<string, any>): boolean {
    const value = attributes[rule.field];
    if (value === undefined) {
      return false;
    }

    switch (rule.operator) {
      case 'equals':
        return value === rule.value;
      case 'contains':
        return String(value).includes(String(rule.value));
      case 'startsWith':
        return String(value).startsWith(String(rule.value));
      case 'endsWith':
        return String(value).endsWith(String(rule.value));
      case 'regex':
        try {
          const regex = new RegExp(rule.value);
          return regex.test(String(value));
        } catch (error) {
          return false;
        }
      default:
        return false;
    }
  }

  private async updateUsageStats(featureFlag: FeatureFlag, enabled: boolean): Promise<void> {
    try {
      featureFlag.usageCount = (featureFlag.usageCount || 0) + 1;
      featureFlag.lastUsedAt = new Date();

      if (!featureFlag.usageStats) {
        featureFlag.usageStats = {
          totalRequests: 0,
          successRequests: 0,
          failedRequests: 0,
          avgResponseTime: 0,
        };
      }

      featureFlag.usageStats.totalRequests++;
      if (enabled) {
        featureFlag.usageStats.successRequests++;
      } else {
        featureFlag.usageStats.failedRequests++;
      }

      await this.featureFlagRepository.save(featureFlag);
    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }
}