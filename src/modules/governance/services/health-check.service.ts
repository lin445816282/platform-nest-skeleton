// @ts-nocheck

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';
import axios from 'axios';
import * as net from 'net';
import * as ping from 'ping';

import { HealthCheck } from '../entities/health-check.entity';

// DTO
import {
  HealthCheckCreateDto,
  HealthCheckResponseDto,
  HealthCheckRunDto,
  HealthCheckRunResponseDto,
  HealthCheckSilenceDto,
} from '../dtos/governance.dto';

@Injectable()
export class HealthCheckService {
  private readonly logger = new Logger(HealthCheckService.name);
  private readonly CACHE_TTL = 60;

  constructor(
    @InjectRepository(HealthCheck)
    private readonly healthCheckRepository: Repository<HealthCheck>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}


  async createHealthCheck(
    userId: string,
    createDto: HealthCheckCreateDto,
  ): Promise<HealthCheckResponseDto> {
    try {
      const existingCheck = await this.healthCheckRepository.findOne({
        where: { name: createDto.name },
      });

      if (existingCheck) {
        throw new Error('filters.search');
      }

      if (filters.component) {
        where.component = filters.component;
      }

      if (filters.status) {
        where.status = filters.status;
      }

      if (filters.isActive !== undefined) {
        where.isActive = filters.isActive;
      }

      const [healthChecks, total] = await this.healthCheckRepository.findAndCount({
        where,
        order: { createdAt: 'DESC' },
        skip,
        take: size,
      });

      const healthCheckResponses = healthChecks.map(check => this.mapToResponseDto(check));

      return {
        healthChecks: healthCheckResponses,
        total,
      };
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async getHealthCheckDetail(
    healthCheckId: string,
  ): Promise<HealthCheckResponseDto | null> {
    try {
      const healthCheck = await this.healthCheckRepository.findOne({
        where: { id: healthCheckId },
      });

      if (!healthCheck) {
        return null;
      }

      return this.mapToResponseDto(healthCheck);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async runHealthCheck(
    healthCheckId: string,
    runDto: HealthCheckRunDto = { force: false },
  ): Promise<HealthCheckRunResponseDto> {
    try {
      const startTime = Date.now();

      const healthCheck = await this.healthCheckRepository.findOne({
        where: { id: healthCheckId },
      });

      if (!healthCheck) {
        throw new Error('Operation failed');
      }

      if (!healthCheck.isActive && !runDto.force) {
        throw new Error('Operation failed');
      }

      const result = await this.executeHealthCheck(healthCheck);

      const previousStatus = healthCheck.status;
      healthCheck.status = result.status;
      healthCheck.latency = result.latency;
      healthCheck.message = result.message;
      healthCheck.details = result.details;
      healthCheck.lastCheckAt = new Date();

      if (!healthCheck.history) {
        healthCheck.history = [];
      }

      healthCheck.history.push({
        timestamp: new Date(),
        status: result.status,
        latency: result.latency,
        message: result.message,
        details: result.details,
      });

      if (healthCheck.history.length > 100) {
        healthCheck.history = healthCheck.history.slice(-100);
      }

      if (result.status === 'healthy') {
        healthCheck.consecutiveFailures = 0;
        healthCheck.lastHealthyAt = new Date();
      } else {
        healthCheck.consecutiveFailures++;
        healthCheck.lastUnhealthyAt = new Date();
      }

      if (healthCheck.consecutiveFailures >= healthCheck.maxConsecutiveFailures) {
        healthCheck.isActive = false;
        this.logger.warn(`${healthCheck.name}`);
      }

      await this.healthCheckRepository.save(healthCheck);

      await this.redis.del(`health_check:${healthCheck.id}`);

      if (previousStatus !== result.status) {
        this.eventEmitter.emit('health.check.status.changed', {
          healthCheckId: healthCheck.id,
          previousStatus,
          currentStatus: result.status,
          message: result.message,
        });

        await this.sendStatusChangeNotification(healthCheck, previousStatus, result.status);
      }

      const duration = Date.now() - startTime;

      return {
        healthCheckId: healthCheck.id,
        status: 'success',
        result: this.mapToResponseDto(healthCheck),
        runAt: new Date(),
        duration,
      };
    } catch (error) {
      this.logger.error('Operation', error.stack);
      return {
        healthCheckId,
        status: 'failed',
        error: error.message,
        runAt: new Date(),
        duration: Date.now() - Date.now(),
      };
    }
  }


  async silenceHealthCheck(
    userId: string,
    healthCheckId: string,
    silenceDto: HealthCheckSilenceDto,
  ): Promise<HealthCheckResponseDto> {
    try {
      const healthCheck = await this.healthCheckRepository.findOne({
        where: { id: healthCheckId },
      });

      if (!healthCheck) {
        throw new Error('Operation failed');
      }

      healthCheck.isSilenced = true;
      healthCheck.silenceReason = silenceDto.reason;
      healthCheck.silencedUntil = silenceDto.until ? new Date(silenceDto.until) : null;
      healthCheck.updatedAt = new Date();
      healthCheck.updatedBy = userId;

      await this.healthCheckRepository.save(healthCheck);

      this.eventEmitter.emit('health.check.silenced', {
        healthCheckId: healthCheck.id,
        userId,
        reason: silenceDto.reason,
        until: healthCheck.silencedUntil,
      });

      return this.mapToResponseDto(healthCheck);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  async unsilenceHealthCheck(
    userId: string,
    healthCheckId: string,
  ): Promise<HealthCheckResponseDto> {
    try {
      const healthCheck = await this.healthCheckRepository.findOne({
        where: { id: healthCheckId },
      });

      if (!healthCheck) {
        throw new Error('Operation failed');
      }

      healthCheck.isSilenced = false;
      healthCheck.silenceReason = null;
      healthCheck.silencedUntil = null;
      healthCheck.updatedAt = new Date();
      healthCheck.updatedBy = userId;

      await this.healthCheckRepository.save(healthCheck);

      this.eventEmitter.emit('health.check.unsilenced', {
        healthCheckId: healthCheck.id,
        userId,
      });

      return this.mapToResponseDto(healthCheck);
    } catch (error) {
      this.logger.error('Operation', error.stack);
      throw error;
    }
  }


  @Cron(CronExpression.EVERY_MINUTE)
  async runScheduledHealthChecks(): Promise<void> {
    try {
      this.logger.log('Operation');

      const now = new Date();

      const healthChecks = await this.healthCheckRepository.find({
        where: {
          isActive: true,
          isSilenced: false,
          $or: [
            { lastCheckAt: null },
            {
              lastCheckAt: {
                $lte: new Date(now.getTime() - 1000),
              },
            },
          ],
        },
      });

      for (const healthCheck of healthChecks) {
        const timeSinceLastCheck = healthCheck.lastCheckAt
          ? now.getTime() - healthCheck.lastCheckAt.getTime()
          : Infinity;

        if (timeSinceLastCheck >= healthCheck.checkInterval) {
          try {
            await this.runHealthCheck(healthCheck.id, { force: false });
            this.logger.log(`${healthCheck.name}`);
          } catch (error) {
            this.logger.error(`${healthCheck.name}`, error.stack);
          }
        }
      }

      this.logger.log('Operation');
    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredSilences(): Promise<void> {
    try {
      this.logger.log('Operation');

      const now = new Date();

      const expiredSilences = await this.healthCheckRepository.find({
        where: {
          isSilenced: true,
          silencedUntil: { $lte: now },
        },
      });

      for (const healthCheck of expiredSilences) {
        try {
          await this.unsilenceHealthCheck('system', healthCheck.id);
          this.logger.log(`${healthCheck.name}`);
        } catch (error) {
          this.logger.error(`${healthCheck.name}`, error.stack);
        }
      }

      this.logger.log('Operation');
    } catch (error) {
      this.logger.error('Operation', error.stack);
    }
  }


  private async executeHealthCheck(healthCheck: HealthCheck): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
    latency: number;
    message: string;
    details: Record<string, any>;
  }> {
    const startTime = Date.now();

    try {
      if (!healthCheck.checkConfig) {
        throw new Error('Operation failed');
      }

      const config = healthCheck.checkConfig;
      let result: any;

      switch (config.type) {
        case 'http':
          result = await this.executeHttpCheck(config);
          break;
        case 'tcp':
          result = await this.executeTcpCheck(config);
          break;
        case 'ping':
          result = await this.executePingCheck(config);
          break;
        case 'custom':
          result = await this.executeCustomCheck(config);
          break;
        default:
          throw new Error(`${config.type}`);
      }

      const latency = Date.now() - startTime;

      let status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown' = 'healthy';
      
      if (healthCheck.thresholds) {
        if (latency >= healthCheck.thresholds.latencyCritical) {
          status = 'unhealthy';
        } else if (latency >= healthCheck.thresholds.latencyWarning) {
          status = 'degraded';
        }
      }

      return {
        status,
        latency,
        message: result.message || 'Operation',
        details: result.details || {},
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      
      return {
        status: 'unhealthy',
        latency,
        message: error.message,
        details: { error: error.stack },
      };
    }
  }

  private async executeHttpCheck(config: any): Promise<{ message: string; details: any }> {
    try {
      const response = await axios({
        method: config.method || 'GET',
        url: config.url,
        headers: config.headers,
        data: config.body,
        timeout: config.timeout || 5000,
        validateStatus: () => true,
      });

      const details = {
        statusCode: response.status,
        responseTime: response.headers['x-response-time'],
        contentType: response.headers['content-type'],
        contentLength: response.headers['content-length'],
      };

      if (config.expectedStatus && response.status !== config.expectedStatus) {
        throw new Error(`Error: config.expectedStatus response.status`);
      }

      if (config.expectedResponse) {
        const expected = JSON.stringify(config.expectedResponse);
        const actual = JSON.stringify(response.data);
        if (expected !== actual) {
          throw new Error('Operation failed');
        }
      }

      return {
        message: `${response.status}`,
        details,
      };
    } catch (error) {
      throw new Error(`${error.message}`);
    }
  }

  private async executeTcpCheck(config: any): Promise<{ message: string; details: any }> {
    return new Promise((resolve, reject) => {
      const socket = new net.Socket();
      const timeout = config.timeout || 5000;

      const timer = setTimeout(() => {
        socket.destroy();
        reject(new Error('Operation'));
      }, timeout);

      socket.connect(config.port, config.host, () => {
        clearTimeout(timer);
        socket.destroy();

        resolve({
          message: `Error: config.host config.port`,
          details: {
            host: config.host,
            port: config.port,
          },
        });
      });

      socket.on('error', (error) => {
        clearTimeout(timer);
        reject(new Error(`${error.message}`));
      });
    });
  }

  private async executePingCheck(config: any): Promise<{ message: string; details: any }> {
    try {
      const result = await ping.promise.probe(config.host, {
        timeout: config.timeout || 5,
      });

      if (!result.alive) {
        throw new Error('Operation failed');
      }

      return {
        message: `${config.host}`,
        details: {
          host: config.host,
          alive: result.alive,
          time: result.time,
          packetLoss: result.packetLoss,
        },
      };
    } catch (error) {
      throw new Error(`${error.message}`);
    }
  }

  private async executeCustomCheck(config: any): Promise<{ message: string; details: any }> {
    return {
      message: 'Operation',
      details: {
        script: config.customScript,
      },
    };
  }


  private async sendStatusChangeNotification(
    healthCheck: HealthCheck,
    previousStatus: string,
    currentStatus: string,
  ): Promise<void> {
    try {
      if (!healthCheck.notifications) {
        return;
      }

      const notifications = healthCheck.notifications;

      if (notifications.onStatusChange) {
        for (const notification of notifications.onStatusChange) {
          await this.sendNotification(notification, {
            healthCheckName: healthCheck.name,
            previousStatus,
            currentStatus,
            message: healthCheck.message,
            timestamp: new Date().toISOString(),
          });
        }
      }

      if (currentStatus === 'degraded' && notifications.onDegraded) {
        for (const notification of notifications.onDegraded) {
          await this.sendNotification(notification, {
            healthCheckName: healthCheck.name,
            status: currentStatus,
            message: healthCheck.message,
            latency: healthCheck.latency,
            timestamp: new Date().toISOString(),
          });
        }
      }

      if (currentStatus === 'unhealthy' && notifications.onUnhealthy) {
        for (const notification of notifications.onUnhealthy) {
          await this.sendNotification(notification, {
            healthCheckName: healthCheck.name,
            status: currentStatus,
            message: healthCheck.message,
            latency: healthCheck.latency,
            consecutiveFailures: healthCheck.consecutiveFailures,
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch (error) {
      this.logger.error('Operation', error.stack);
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


  private mapToResponseDto(healthCheck: HealthCheck): HealthCheckResponseDto {
    return {
      id: healthCheck.id,
      name: healthCheck.name,
      description: healthCheck.description,
      component: healthCheck.component,
      status: healthCheck.status,
      latency: healthCheck.latency,
      message: healthCheck.message,
      details: healthCheck.details,
      checkInterval: healthCheck.checkInterval,
      timeout: healthCheck.timeout,
      checkConfig: healthCheck.checkConfig,
      thresholds: healthCheck.thresholds,
      dependencies: healthCheck.dependencies,
      notifications: healthCheck.notifications,
      history: healthCheck.history,
      lastCheckAt: healthCheck.lastCheckAt,
      lastHealthyAt: healthCheck.lastHealthyAt,
      lastUnhealthyAt: healthCheck.lastUnhealthyAt,
      consecutiveFailures: healthCheck.consecutiveFailures,
      maxConsecutiveFailures: healthCheck.maxConsecutiveFailures,
      isActive: healthCheck.isActive,
      isSilenced: healthCheck.isSilenced,
      silencedUntil: healthCheck.silencedUntil,
      silenceReason: healthCheck.silenceReason,
      metadata: healthCheck.metadata,
      createdAt: healthCheck.createdAt,
      updatedAt: healthCheck.updatedAt,
      createdBy: healthCheck.createdBy,
      updatedBy: healthCheck.updatedBy,
    };
  }
}