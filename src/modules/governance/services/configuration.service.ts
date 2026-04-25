// @ts-nocheck

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';

import { Configuration } from '../entities/configuration.entity';

// DTO
import {
  ConfigurationCreateDto,
  ConfigurationResponseDto,
  ConfigurationGetDto,
  ConfigurationGetResponseDto,
} from '../dtos/governance.dto';

@Injectable()
export class ConfigurationService {
  private readonly logger = new Logger(ConfigurationService.name);
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(Configuration)
    private readonly configurationRepository: Repository<Configuration>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}


  async createConfiguration(
    userId: string,
    createDto: ConfigurationCreateDto,
  ): Promise<ConfigurationResponseDto> {
    try {
      const existingConfig = await this.configurationRepository.findOne({
        where: {
          key: createDto.key,
          environment: createDto.environment || 'production',
          namespace: createDto.namespace || 'default',
        },
      });

      if (existingConfig) {
        throw new Error('createDto.key');
      }

      // Validate dependencies
      if (createDto.dependencies) {
        for (const dependency of createDto.dependencies) {
          const depValue = createDto.value;
          switch (dependency.type) {
            case 'equals':
              if (depValue !== dependency.requiredValue) {
                throw new Error(`${dependency.configurationKey}`);
              }
              break;
            case 'notEquals':
              if (depValue === dependency.requiredValue) {
                throw new Error('dependency.configurationKey');
              }
              break;
          }
        }
      }

      await this.updateUsageStats(configuration);

      const result: ConfigurationGetResponseDto = {
        key: configuration.key,
        value: this.parseValue(configuration.value, configuration.valueType),
        valueType: configuration.valueType,
        environment: configuration.environment,
        namespace: configuration.namespace,
        isEncrypted: configuration.isEncrypted,
        isSensitive: configuration.isSensitive,
        metadata: configuration.metadata,
        retrievedAt: new Date(),
      };

      await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(result));

      return result;
    } catch (error) {
      this.logger.error('         ', error.stack);
      throw error;
    }
  }


  async getConfigurations(
    page: number = 1,
    size: number = 20,
    filters: {
      search?: string;
      environment?: string;
      namespace?: string;
      isActive?: boolean;
      isEncrypted?: boolean;
      isSensitive?: boolean;
    } = {},
  ): Promise<{ configurations: ConfigurationResponseDto[]; total: number }> {
    try {
      const skip = (page - 1) * size;
      const where: any = {};

      if (filters.search) {
        where.key = { $like: `%${filters.search}%` };
      }

      if (filters.environment) {
        where.environment = filters.environment;
      }

      if (filters.namespace) {
        where.namespace = filters.namespace;
      }

      if (filters.isActive !== undefined) {
        where.isActive = filters.isActive;
      }

      if (filters.isEncrypted !== undefined) {
        where.isEncrypted = filters.isEncrypted;
      }

      if (filters.isSensitive !== undefined) {
        where.isSensitive = filters.isSensitive;
      }

      const [configurations, total] = await this.configurationRepository.findAndCount({
        where,
        order: { createdAt: 'DESC' },
        skip,
        take: size,
      });

      const configurationResponses = configurations.map(config => this.mapToResponseDto(config));

      return {
        configurations: configurationResponses,
        total,
      };
    } catch (error) {
      this.logger.error('            ', error.stack);
      throw error;
    }
  }


  async updateConfiguration(
    userId: string,
    configurationId: string,
    updates: Partial<Configuration>,
    reason?: string,
  ): Promise<ConfigurationResponseDto> {
    try {
      const configuration = await this.configurationRepository.findOne({
        where: { id: configurationId },
      });

      if (!configuration) {
        throw new Error('Operation failed');
      }

      const oldValue = configuration.value;
      const changes = this.getChanges(configuration, updates);

      if (updates.value !== undefined) {
        await this.validateConfigurationValue(updates.value, configuration.validationRules);
      }

      Object.assign(configuration, updates);
      configuration.updatedAt = new Date();
      configuration.updatedBy = userId;

      if (!configuration.changeHistory) {
        configuration.changeHistory = [];
      }

      configuration.changeHistory.push({
        timestamp: new Date(),
        oldValue,
        newValue: configuration.value,
        changedBy: userId,
        reason: reason || '      ',
        rollbackPossible: true,
      });

      if (configuration.changeHistory.length > 50) {
        configuration.changeHistory = configuration.changeHistory.slice(-50);
      }

      await this.configurationRepository.save(configuration);

      await this.clearConfigurationCache(configuration);

      this.eventEmitter.emit('configuration.updated', {
        configurationId: configuration.id,
        userId,
        key: configuration.key,
        environment: configuration.environment,
        namespace: configuration.namespace,
        changes,
        reason,
      });

      return this.mapToResponseDto(configuration);
    } catch (error) {
      this.logger.error('         ', error.stack);
      throw error;
    }
  }


  async deleteConfiguration(
    userId: string,
    configurationId: string,
    reason?: string,
  ): Promise<void> {
    try {
      const configuration = await this.configurationRepository.findOne({
        where: { id: configurationId },
      });

      if (!configuration) {
        throw new Error('Operation failed');
      }

      await this.configurationRepository.softDelete(configurationId);

      await this.clearConfigurationCache(configuration);

      this.eventEmitter.emit('configuration.deleted', {
        configurationId: configuration.id,
        userId,
        key: configuration.key,
        environment: configuration.environment,
        namespace: configuration.namespace,
        reason,
      });
    } catch (error) {
      this.logger.error('         ', error.stack);
      throw error;
    }
  }


  async rollbackConfiguration(
    userId: string,
    configurationId: string,
    historyIndex: number,
    reason?: string,
  ): Promise<ConfigurationResponseDto> {
    try {
      const configuration = await this.configurationRepository.findOne({
        where: { id: configurationId },
      });

      if (!configuration) {
        throw new Error('Operation failed');
      }

      if (!configuration.changeHistory || configuration.changeHistory.length === 0) {
        throw new Error('Operation failed');
      }

      if (historyIndex < 0 || historyIndex >= configuration.changeHistory.length) {
        throw new Error('Operation failed');
      }

      const historyEntry = configuration.changeHistory[historyIndex];
      if (!historyEntry.rollbackPossible) {
        throw new Error('Operation failed');
      }

      const oldValue = configuration.value;
      configuration.value = historyEntry.oldValue;
      configuration.updatedAt = new Date();
      configuration.updatedBy = userId;

      configuration.changeHistory.push({
        timestamp: new Date(),
        oldValue,
        newValue: configuration.value,
        changedBy: userId,
        reason: reason || `${historyIndex}`,
        rollbackPossible: true,
      });

      await this.configurationRepository.save(configuration);

      await this.clearConfigurationCache(configuration);

      this.eventEmitter.emit('configuration.rolledback', {
        configurationId: configuration.id,
        userId,
        key: configuration.key,
        environment: configuration.environment,
        namespace: configuration.namespace,
        historyIndex,
        reason,
      });

      return this.mapToResponseDto(configuration);
    } catch (error) {
      this.logger.error('         ', error.stack);
      throw error;
    }
  }


  @Cron(CronExpression.EVERY_HOUR)
  async processEffectiveConfigurations(): Promise<void> {
    try {
      this.logger.log('Operation');

      const now = new Date();

      const configsToActivate = await this.configurationRepository.find({
        where: {
          isActive: false,
          effectiveFrom: { $lte: now },
          $or: [
            { effectiveUntil: null },
            { effectiveUntil: { $gt: now } },
          ],
        },
      });

      for (const config of configsToActivate) {
        try {
          config.isActive = true;
          config.updatedAt = new Date();
          config.updatedBy = 'system';

          await this.configurationRepository.save(config);

          await this.clearConfigurationCache(config);

          this.logger.log(`${config.key}`);
        } catch (error) {
          this.logger.error(`${config.key}`, error.stack);
        }
      }

      const configsToDeactivate = await this.configurationRepository.find({
        where: {
          isActive: true,
          effectiveUntil: { $lte: now },
        },
      });

      for (const config of configsToDeactivate) {
        try {
          config.isActive = false;
          config.updatedAt = new Date();
          config.updatedBy = 'system';

          await this.configurationRepository.save(config);

          await this.clearConfigurationCache(config);

          this.logger.log(`${config.key}`);
        } catch (error) {
          this.logger.error(`${config.key}`, error.stack);
        }
      }

      this.logger.log('            ');
    } catch (error) {
      this.logger.error('            ', error.stack);
    }
  }


  private async validateConfigurationValue(
    value: string,
    validationRules?: any,
  ): Promise<void> {
    if (!validationRules) {
      return;
    }

    if (validationRules.required && !value) {
      throw new Error('Operation failed');
    }

    if (validationRules.minLength !== undefined && value.length < validationRules.minLength) {
      throw new Error(`${validationRules.minLength}`);
    }

    if (validationRules.maxLength !== undefined && value.length > validationRules.maxLength) {
      throw new Error(`${validationRules.maxLength}`);
    }

    if (validationRules.pattern) {
      const regex = new RegExp(validationRules.pattern);
      if (!regex.test(value)) {
        throw new Error('Operation failed');
      }
    }

    if (validationRules.allowedValues && validationRules.allowedValues.length > 0) {
      if (!validationRules.allowedValues.includes(value)) {
        throw new Error(`Error: validationRules.allowedValues.join(', ')`);
      }
    }

    if (validationRules.customValidator) {
      this.logger.log(`${validationRules.customValidator}`);
    }
  }

  private parseValue(value: string, valueType: string): any {
    try {
      switch (valueType) {
        case 'number':
          return parseFloat(value);
        case 'boolean':
          return value.toLowerCase() === 'true';
        case 'json':
          return JSON.parse(value);
        case 'array':
          return JSON.parse(value);
        case 'object':
          return JSON.parse(value);
        default:
          return value;
      }
    } catch (error) {
      throw new Error(`${error.message}`);
    }
  }

  private getCacheKey(getDto: ConfigurationGetDto): string {
    return `config:${getDto.environment || 'production'}:${getDto.namespace || 'default'}:${getDto.key}`;
  }

  private async clearConfigurationCache(configuration: Configuration): Promise<void> {
    const cacheKey = this.getCacheKey({
      key: configuration.key,
      environment: configuration.environment,
      namespace: configuration.namespace,
    });
    await this.redis.del(cacheKey);
  }

  private async updateUsageStats(configuration: Configuration): Promise<void> {
    try {
      configuration.usageCount = (configuration.usageCount || 0) + 1;
      configuration.lastUsedAt = new Date();

      if (!configuration.usageStats) {
        configuration.usageStats = {
          totalAccesses: 0,
          errorCount: 0,
        };
      }

      configuration.usageStats.totalAccesses++;
      configuration.usageStats.lastAccessedAt = new Date();

      await this.configurationRepository.save(configuration);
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

  private mapToResponseDto(configuration: Configuration): ConfigurationResponseDto {
    return {
      id: configuration.id,
      key: configuration.key,
      description: configuration.description,
      value: configuration.value,
      valueType: configuration.valueType,
      environment: configuration.environment,
      namespace: configuration.namespace,
      isActive: configuration.isActive,
      isEncrypted: configuration.isEncrypted,
      isSensitive: configuration.isSensitive,
      validationRules: configuration.validationRules,
      metadata: configuration.metadata,
      dependencies: configuration.dependencies,
      changeHistory: configuration.changeHistory,
      effectiveFrom: configuration.effectiveFrom,
      effectiveUntil: configuration.effectiveUntil,
      rolloutStrategy: configuration.rolloutStrategy,
      rolloutConfig: configuration.rolloutConfig,
      notifications: configuration.notifications,
      usageCount: configuration.usageCount,
      lastUsedAt: configuration.lastUsedAt,
      usageStats: configuration.usageStats,
      impactLevel: configuration.impactLevel,
      requiresRestart: configuration.requiresRestart,
      requiresRevalidation: configuration.requiresRevalidation,
      createdAt: configuration.createdAt,
      updatedAt: configuration.updatedAt,
      createdBy: configuration.createdBy,
      updatedBy: configuration.updatedBy,
    };
  }
}