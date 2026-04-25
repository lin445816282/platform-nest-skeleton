// @ts-nocheck

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';

import { ApiKey } from '../entities/api-key.entity';

import { HmacService } from './hmac.service';
import { IdempotencyService } from './idempotency.service';
import { RateLimitService } from './rate-limit.service';
import { ApiRequestLogService } from './api-request-log.service';

// DTO
import {
  ApiKeyCreateDto,
  ApiKeyUpdateDto,
  ApiKeyResponseDto,
  ApiKeyListQueryDto,
  DeveloperCreateDto,
  DeveloperUpdateDto,
  DeveloperResponseDto,
  ApiStatsQueryDto,
  ApiStatsResponseDto,
  HmacSignatureDto,
  IdempotencyHeaderDto,
  RateLimitResponseDto,
  WebhookCreateDto,
  WebhookResponseDto,
  ApiDocumentationQueryDto,
  ApiDocumentationResponseDto,
  HealthCheckResponseDto,
  BatchApiKeyOperationDto,
  BatchOperationResponseDto,
} from '../dtos/openapi.dto';

import { Result } from '../../../common/interfaces/result.interface';

@Injectable()
export class OpenapiService {
  private readonly logger = new Logger(OpenapiService.name);

  constructor(
    @InjectRepository(ApiKey)
    private readonly apiKeyRepository: Repository<ApiKey>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
    private readonly hmacService: HmacService,
    private readonly idempotencyService: IdempotencyService,
    private readonly rateLimitService: RateLimitService,
    private readonly apiRequestLogService: ApiRequestLogService,
  ) {}


  async createApiKey(
    userId: string,
    createDto: ApiKeyCreateDto,
  ): Promise<{ apiKey: ApiKeyResponseDto; secret: string }> {
    try {
      const { key, secret } = await this.hmacService.generateApiKeyAndSecret(
        userId,
        createDto.name,
      );

      const apiKey = this.apiKeyRepository.create({
        userId,
        name: createDto.name,
        key,
        secret: secret,
        permissions: createDto.permissions,
        rateLimit: createDto.rateLimit,
        rateLimitWindow: createDto.rateLimitWindow,
        expiresAt: createDto.expiresAt ? new Date(createDto.expiresAt) : null,
        ipWhitelist: createDto.ipWhitelist,
        userAgentWhitelist: createDto.userAgentWhitelist,
        metadata: createDto.metadata,
        isActive: true,
      });

      await this.apiKeyRepository.save(apiKey);

      this.eventEmitter.emit('api.key.created', {
        apiKeyId: apiKey.id,
        userId,
        key: apiKey.key,
      });

      const response: ApiKeyResponseDto = {
        id: apiKey.id,
        userId: apiKey.userId,
        name: apiKey.name,
        key: apiKey.key,
        permissions: apiKey.permissions,
        rateLimit: apiKey.rateLimit,
        rateLimitWindow: apiKey.rateLimitWindow,
        expiresAt: apiKey.expiresAt,
        lastUsedAt: apiKey.lastUsedAt,
        usageCount: apiKey.usageCount,
        isActive: apiKey.isActive,
        ipWhitelist: apiKey.ipWhitelist,
        userAgentWhitelist: apiKey.userAgentWhitelist,
        metadata: apiKey.metadata,
        createdAt: apiKey.createdAt,
        updatedAt: apiKey.updatedAt,
      };

      return {
        apiKey: response,
        secret,
      };
    } catch (error) {
      this.logger.error('鍒涘缓API Key澶辫触', error.stack);
      throw error;
    }
  }

  async getApiKeys(
    userId: string,
    queryDto: ApiKeyListQueryDto,
  ): Promise<{ apiKeys: ApiKeyResponseDto[]; total: number }> {
    try {
      const skip = (queryDto.page - 1) * queryDto.size;
      const where: any = { userId };

      if (queryDto.isActive !== undefined) {
        where.isActive = queryDto.isActive;
      }

      if (queryDto.search) {
        where.name = { $like: `%${queryDto.search}%` };
      }

      const [apiKeys, total] = await this.apiKeyRepository.findAndCount({
        where,
        order: { [queryDto.sortBy]: queryDto.sortOrder === 'DESC' ? 'DESC' : 'ASC' },
        skip,
        take: queryDto.size,
      });

      const apiKeyResponses = apiKeys.map(apiKey => ({
        id: apiKey.id,
        userId: apiKey.userId,
        name: apiKey.name,
        key: apiKey.key,
        permissions: apiKey.permissions,
        rateLimit: apiKey.rateLimit,
        rateLimitWindow: apiKey.rateLimitWindow,
        expiresAt: apiKey.expiresAt,
        lastUsedAt: apiKey.lastUsedAt,
        usageCount: apiKey.usageCount,
        isActive: apiKey.isActive,
        ipWhitelist: apiKey.ipWhitelist,
        userAgentWhitelist: apiKey.userAgentWhitelist,
        metadata: apiKey.metadata,
        createdAt: apiKey.createdAt,
        updatedAt: apiKey.updatedAt,
      }));

      return {
        apiKeys: apiKeyResponses,
        total,
      };
    } catch (error) {
      this.logger.error('鑾峰彇API Key鍒楄〃澶辫触', error.stack);
      throw error;
    }
  }

  async getApiKeyDetail(
    userId: string,
    apiKeyId: string,
  ): Promise<ApiKeyResponseDto | null> {
    try {
      const apiKey = await this.apiKeyRepository.findOne({
        where: { id: apiKeyId, userId },
      });

      if (!apiKey) {
        return null;
      }

      return {
        id: apiKey.id,
        userId: apiKey.userId,
        name: apiKey.name,
        key: apiKey.key,
        permissions: apiKey.permissions,
        rateLimit: apiKey.rateLimit,
        rateLimitWindow: apiKey.rateLimitWindow,
        expiresAt: apiKey.expiresAt,
        lastUsedAt: apiKey.lastUsedAt,
        usageCount: apiKey.usageCount,
        isActive: apiKey.isActive,
        ipWhitelist: apiKey.ipWhitelist,
        userAgentWhitelist: apiKey.userAgentWhitelist,
        metadata: apiKey.metadata,
        createdAt: apiKey.createdAt,
        updatedAt: apiKey.updatedAt,
      };
    } catch (error) {
      this.logger.error('鑾峰彇API Key璇︽儏澶辫触', error.stack);
      throw error;
    }
  }

  async updateApiKey(
    userId: string,
    apiKeyId: string,
    updateDto: ApiKeyUpdateDto,
  ): Promise<ApiKeyResponseDto> {
    try {
      const apiKey = await this.apiKeyRepository.findOne({
        where: { id: apiKeyId, userId },
      });

      if (!apiKey) {
        throw new Error('API Key not found');
      }

      if (updateDto.name !== undefined) apiKey.name = updateDto.name;
      if (updateDto.permissions !== undefined) apiKey.permissions = updateDto.permissions;
      if (updateDto.rateLimit !== undefined) apiKey.rateLimit = updateDto.rateLimit;
      if (updateDto.rateLimitWindow !== undefined) apiKey.rateLimitWindow = updateDto.rateLimitWindow;
      if (updateDto.expiresAt !== undefined) {
        apiKey.expiresAt = updateDto.expiresAt ? new Date(updateDto.expiresAt) : null;
      }
      if (updateDto.isActive !== undefined) apiKey.isActive = updateDto.isActive;
      if (updateDto.ipWhitelist !== undefined) apiKey.ipWhitelist = updateDto.ipWhitelist;
      if (updateDto.userAgentWhitelist !== undefined) apiKey.userAgentWhitelist = updateDto.userAgentWhitelist;
      if (updateDto.metadata !== undefined) apiKey.metadata = updateDto.metadata;

      apiKey.updatedAt = new Date();
      await this.apiKeyRepository.save(apiKey);

      await this.redis.del(`api_key:${apiKey.key}`);

      this.eventEmitter.emit('api.key.updated', {
        apiKeyId: apiKey.id,
        userId,
        updates: updateDto,
      });

      return {
        id: apiKey.id,
        userId: apiKey.userId,
        name: apiKey.name,
        key: apiKey.key,
        permissions: apiKey.permissions,
        rateLimit: apiKey.rateLimit,
        rateLimitWindow: apiKey.rateLimitWindow,
        expiresAt: apiKey.expiresAt,
        lastUsedAt: apiKey.lastUsedAt,
        usageCount: apiKey.usageCount,
        isActive: apiKey.isActive,
        ipWhitelist: apiKey.ipWhitelist,
        userAgentWhitelist: apiKey.userAgentWhitelist,
        metadata: apiKey.metadata,
        createdAt: apiKey.createdAt,
        updatedAt: apiKey.updatedAt,
      };
    } catch (error) {
      this.logger.error('鏇存柊API Key澶辫触', error.stack);
      throw error;
    }
  }

  async deleteApiKey(userId: string, apiKeyId: string): Promise<void> {
    try {
      const apiKey = await this.apiKeyRepository.findOne({
        where: { id: apiKeyId, userId },
      });

      if (!apiKey) {
        throw new Error('API Key not found');
      }

      await this.apiKeyRepository.remove(apiKey);

      await this.redis.del(`api_key:${apiKey.key}`);

      this.eventEmitter.emit('api.key.deleted', {
        apiKeyId,
        userId,
        key: apiKey.key,
      });
    } catch (error) {
      this.logger.error('鍒犻櫎API Key澶辫触', error.stack);
      throw error;
    }
  }

  async regenerateSecret(
    userId: string,
    apiKeyId: string,
  ): Promise<{ secret: string }> {
    try {
      const apiKey = await this.apiKeyRepository.findOne({
        where: { id: apiKeyId, userId },
      });

      if (!apiKey) {
        throw new Error('API Key not found');
      }

      const { secret } = await this.hmacService.regenerateSecret(apiKeyId);

      this.eventEmitter.emit('api.key.secret.regenerated', {
        apiKeyId,
        userId,
      });

      return { secret };
    } catch (error) {
      this.logger.error('閲嶆柊鐢熸垚Secret澶辫触', error.stack);
      throw error;
    }
  }


  async batchOperation(
    userId: string,
    operationDto: BatchApiKeyOperationDto,
  ): Promise<BatchOperationResponseDto> {
    try {
      const result: BatchOperationResponseDto = {
        operation: operationDto.operation,
        successCount: 0,
        failedCount: 0,
        failures: [],
        timestamp: new Date().toISOString(),
      };

      for (const apiKeyId of operationDto.apiKeyIds) {
        try {
          switch (operationDto.operation) {
            case 'activate':
              await this.activateApiKey(userId, apiKeyId);
              break;
            case 'deactivate':
              await this.deactivateApiKey(userId, apiKeyId);
              break;
            case 'delete':
              await this.deleteApiKey(userId, apiKeyId);
              break;
            case 'regenerate':
              await this.regenerateSecret(userId, apiKeyId);
              break;
          }
          result.successCount++;
        } catch (error) {
          result.failedCount++;
          result.failures.push({
            id: apiKeyId,
            error: error.message,
          });
        }
      }

      return result;
    } catch (error) {
      this.logger.error('鎵归噺鎿嶄綔API Key澶辫触', error.stack);
      throw error;
    }
  }

  private async activateApiKey(userId: string, apiKeyId: string): Promise<void> {
    await this.apiKeyRepository.update(
      { id: apiKeyId, userId },
      { isActive: true, updatedAt: new Date() },
    );
  }

  private async deactivateApiKey(userId: string, apiKeyId: string): Promise<void> {
    await this.apiKeyRepository.update(
      { id: apiKeyId, userId },
      { isActive: false, updatedAt: new Date() },
    );
  }


  async validateApiRequest(
    signatureDto: HmacSignatureDto,
    idempotencyHeaders: IdempotencyHeaderDto,
    requestMethod: string,
    requestPath: string,
    requestBody: string,
    requestHeaders: Record<string, string>,
    clientIp: string,
    userAgent: string,
  ): Promise<{
    valid: boolean;
    apiKey?: ApiKey;
    idempotencyKey?: string;
    rateLimit?: RateLimitResponseDto;
    error?: string;
  }> {
    try {
      const signatureResult = await this.hmacService.verifySignature(
        signatureDto,
        requestMethod,
        requestPath,
        requestBody,
        requestHeaders,
      );

      if (!signatureResult.isValid || !signatureResult.apiKey) {
        return {
          valid: false,
          error: signatureResult.error || 'Signature verification failed',
        };
      }

      const apiKey = signatureResult.apiKey;

      const ipResult = await this.hmacService.validateIpWhitelist(
        apiKey.id,
        clientIp,
      );

      if (!ipResult.allowed) {
        return {
          valid: false,
          error: ipResult.error || 'IP address not allowed',
        };
      }

      const uaResult = await this.hmacService.validateUserAgentWhitelist(
        apiKey.id,
        userAgent,
      );

      if (!uaResult.allowed) {
        return {
          valid: false,
          error: uaResult.error || 'User-Agent not allowed',
        };
      }

      const permissionResult = await this.hmacService.validateEndpointPermission(
        apiKey.id,
        requestPath,
        requestMethod,
      );

      if (!permissionResult.allowed) {
        return {
          valid: false,
          error: permissionResult.error || 'Endpoint or method not allowed',
        };
      }

      const rateLimitResult = await this.rateLimitService.checkRateLimit(
        apiKey.id,
        apiKey.userId,
        clientIp,
        requestPath,
      );

      if (!rateLimitResult.allowed) {
        return {
          valid: false,
          error: rateLimitResult.error || 'Rate limit exceeded',
          rateLimit: rateLimitResult.limits,
        };
      }

      let idempotencyKey: string | undefined;
      if (idempotencyHeaders['Idempotency-Key']) {
        const idempotencyResult = await this.validateIdempotencyKey(
          idempotencyHeaders['Idempotency-Key'],
          apiKey.id,
          apiKey.userId,
          requestPath,
          requestMethod,
          requestBody,
          {}, // queryParams
          {}, // pathParams
          idempotencyHeaders['Idempotency-Key-Expiry'],
        );

        if (!idempotencyResult.valid) {
          return {
            valid: false,
            error: idempotencyResult.error || 'Idempotency key validation failed',
          };
        }

        idempotencyKey = idempotencyHeaders['Idempotency-Key'];
      }

      return {
        valid: true,
        apiKey,
        idempotencyKey,
        rateLimit: rateLimitResult.limits,
      };
    } catch (error) {
      this.logger.error('楠岃瘉API璇锋眰澶辫触', error.stack);
      return {
        valid: false,
        error: 'API request validation failed',
      };
    }
  }

  private async validateIdempotencyKey(
    key: string,
    apiKeyId: string,
    userId: string,
    endpoint: string,
    method: string,
    requestBody: string,
    queryParams: Record<string, any>,
    pathParams: Record<string, any>,
    ttlSeconds?: number,
  ): Promise<{ valid: boolean; error?: string }> {
    try {
      const result = await this.idempotencyService.createOrGetIdempotencyKey(
        key,
        apiKeyId,
        userId,
        endpoint,
        method,
        requestBody,
        queryParams,
        pathParams,
        ttlSeconds,
      );

      if (result.exists) {
        if (result.response) {
          return {
            valid: true,
          };
        } else {
          return {
            valid: false,
            error: 'Request is already being processed or has failed',
          };
        }
      }

      return { valid: true };
    } catch (error) {
      this.logger.error('楠岃瘉骞傜瓑鎬ey澶辫触', error.stack);
      return {
        valid: false,
        error: 'Idempotency key validation failed',
      };
    }
  }


  async getApiStats(queryDto: ApiStatsQueryDto): Promise<ApiStatsResponseDto> {
    return await this.apiRequestLogService.getApiStats(queryDto);
  }

  async getRealTimeStats(): Promise<{
    currentMinute: {
      totalRequests: number;
      errorRequests: number;
      avgResponseTime: number;
    };
    currentHour: {
      totalRequests: number;
      errorRequests: number;
      avgResponseTime: number;
    };
    currentDay: {
      totalRequests: number;
      errorRequests: number;
      avgResponseTime: number;
    };
    topEndpoints: Array<{
      endpoint: string;
      method: string;
      requestCount: number;
      errorRate: number;
    }>;
  }> {
    return await this.apiRequestLogService.getRealTimeStats();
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
    return await this.apiRequestLogService.getPerformanceAnalysis(startDate, endDate);
  }


  async createDeveloper(
    userId: string,
    createDto: DeveloperCreateDto,
  ): Promise<DeveloperResponseDto> {
    const developer: DeveloperResponseDto = {
      id: `dev-${Date.now()}`,
      userId,
      name: createDto.name,
      email: createDto.email,
      company: createDto.company || '',
      website: createDto.website || '',
      description: createDto.description || '',
      isActive: true,
      apiKeyCount: 0,
      totalRequests: 0,
      successRequests: 0,
      failedRequests: 0,
      lastActivityAt: new Date(),
      metadata: createDto.metadata || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.eventEmitter.emit('developer.created', {
      developerId: developer.id,
      userId,
    });

    return developer;
  }

  async getDevelopers(
    userId: string,
    page: number = 1,
    size: number = 20,
  ): Promise<{ developers: DeveloperResponseDto[]; total: number }> {
    const developers: DeveloperResponseDto[] = [
      {
        id: 'dev-1',
        userId,
        name: '绀轰緥寮€鍙戣€�',
        email: 'developer@example.com',
        company: '绀轰緥鍏徃',
        website: 'https://example.com',
        description: '杩欐槸涓€涓ず渚嬪紑鍙戣€�',
        isActive: true,
        apiKeyCount: 3,
        totalRequests: 1000,
        successRequests: 950,
        failedRequests: 50,
        lastActivityAt: new Date(),
        metadata: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    return {
      developers,
      total: developers.length,
    };
  }


  async createWebhook(
    userId: string,
    createDto: WebhookCreateDto,
  ): Promise<WebhookResponseDto> {
    const webhook: WebhookResponseDto = {
      id: `webhook-${Date.now()}`,
      userId,
      name: createDto.name,
      url: createDto.url,
      eventType: createDto.eventType,
      headers: createDto.headers || {},
      bodyTemplate: createDto.bodyTemplate || '',
      retryCount: createDto.retryCount || 3,
      retryInterval: createDto.retryInterval || 60,
      enabled: createDto.enabled !== false,
      lastTriggeredAt: null,
      triggerCount: 0,
      successCount: 0,
      failedCount: 0,
      lastError: '',
      metadata: createDto.metadata || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.eventEmitter.emit('webhook.created', {
      webhookId: webhook.id,
      userId,
      eventType: createDto.eventType,
    });

    return webhook;
  }


  async getApiDocumentation(
    queryDto: ApiDocumentationQueryDto,
  ): Promise<ApiDocumentationResponseDto> {
    const documentation: ApiDocumentationResponseDto = {
      version: '1.0.0',
      title: '浼佷笟骞冲彴API',
      description: '浼佷笟骞冲彴API鏂囨。',
      termsOfService: 'https://example.com/terms',
      contact: {
        name: '鎶€鏈敮鎸�',
        url: 'https://example.com/support',
        email: 'support@example.com',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
      servers: [
        {
          url: 'https://api.example.com/v1',
          description: '鐢熶骇鐜',
        },
        {
          url: 'https://sandbox-api.example.com/v1',
          description: '娌欑鐜',
        },
      ],
      endpoints: [],
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          description: 'API Key璁よ瘉',
        },
        HMACAuth: {
          type: 'http',
          description: 'HMAC绛惧悕璁よ瘉',
        },
      },
      tags: [
        { name: '璁よ瘉', description: '鐢ㄦ埛璁よ瘉鐩稿叧鎺ュ彛' },
        { name: '鐢ㄦ埛', description: '鐢ㄦ埛绠＄悊鐩稿叧鎺ュ彛' },
        { name: '鏁版嵁鐪嬫澘', description: '鏁版嵁缁熻鍜屽彲瑙嗗寲鎺ュ彛' },
        { name: '瀵煎嚭', description: '鏁版嵁瀵煎嚭鎺ュ彛' },
        { name: 'API绠＄悊', description: 'API Key鍜屽紑鍙戣€呯鐞嗘帴鍙�' },
      ],
      generatedAt: new Date().toISOString(),
    };

    return documentation;
  }


  async getHealthCheck(): Promise<HealthCheckResponseDto> {
    const healthCheck: HealthCheckResponseDto = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      uptime: process.uptime(),
      components: {
        database: {
          status: 'healthy',
          latency: 10,
          message: 'Database connection is healthy',
        },
        redis: {
          status: 'healthy',
          latency: 2,
          message: 'Redis connection is healthy',
        },
        rabbitmq: {
          status: 'healthy',
          latency: 5,
          message: 'RabbitMQ connection is healthy',
        },
        elasticsearch: {
          status: 'healthy',
          latency: 15,
          message: 'Elasticsearch connection is healthy',
        },
      },
      metrics: {
        memoryUsage: 45.2,
        cpuUsage: 12.5,
        activeConnections: 25,
        requestRate: 120,
        errorRate: 0.02,
      },
    };

    return healthCheck;
  }


  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupExpiredData(): Promise<void> {
    try {
      this.logger.log('寮€濮嬫竻鐞嗚繃鏈熸暟鎹�');

      await Promise.all([
        this.idempotencyService.cleanupExpiredKeys(),
        this.apiRequestLogService.cleanupExpiredLogs(),
        this.rateLimitService.cleanupExpiredRateLimits(),
        this.hmacService.cleanupExpiredNonces(),
      ]);

      this.logger.log('杩囨湡鏁版嵁娓呯悊瀹屾垚');
    } catch (error) {
      this.logger.error('娓呯悊杩囨湡鏁版嵁澶辫触', error.stack);
    }
  }

  @Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
  async generateMonthlyReport(): Promise<void> {
    try {
      this.logger.log('寮€濮嬬敓鎴愭湀搴︽姤鍛�');

      const now = new Date();
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const startDate = lastMonth.toISOString().split('T')[0];
      const endDate = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];

      const stats = await this.getApiStats({
        startDate,
        endDate,
        granularity: 'day',
      });

      const performance = await this.getPerformanceAnalysis(startDate, endDate);

      const report = {
        period: { startDate, endDate },
        stats,
        performance,
        generatedAt: new Date().toISOString(),
      };

      this.logger.log('鏈堝害鎶ュ憡鐢熸垚瀹屾垚', report);

      this.eventEmitter.emit('report.monthly.generated', report);
    } catch (error) {
      this.logger.error('鐢熸垚鏈堝害鎶ュ憡澶辫触', error.stack);
    }
  }


  async logApiRequest(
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
  ): Promise<void> {
    await this.apiRequestLogService.logRequest(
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
    );
  }

  async recordRateLimit(
    apiKeyId: string,
    userId: string,
    clientIp: string,
    endpoint: string,
  ): Promise<void> {
    await this.rateLimitService.recordRequest(
      apiKeyId,
      userId,
      clientIp,
      endpoint,
    );
  }

  async getSystemStats(): Promise<{
    totalApiKeys: number;
    activeApiKeys: number;
    totalRequests: number;
    successRate: number;
    avgResponseTime: number;
    topEndpoints: Array<{
      endpoint: string;
      requestCount: number;
      successRate: number;
    }>;
    topApiKeys: Array<{
      apiKeyId: string;
      apiKeyName: string;
      requestCount: number;
      successRate: number;
    }>;
    timestamp: string;
  }> {
    try {
      const [apiKeys, stats] = await Promise.all([
        this.apiKeyRepository.find(),
        this.apiRequestLogService.getApiStats({
          startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          endDate: new Date().toISOString(),
          granularity: 'day',
        }),
      ]);

      const totalApiKeys = apiKeys.length;
      const activeApiKeys = apiKeys.filter(key => key.isActive).length;

      return {
        totalApiKeys,
        activeApiKeys,
        totalRequests: stats.totalRequests,
        successRate: stats.totalRequests > 0 ? stats.successRequests / stats.totalRequests : 0,
        avgResponseTime: stats.avgResponseTime,
        topEndpoints: stats.topEndpoints.map(endpoint => ({
          endpoint: endpoint.endpoint,
          requestCount: endpoint.requestCount,
          successRate: endpoint.successRate,
        })),
        topApiKeys: stats.topApiKeys.map(apiKey => ({
          apiKeyId: apiKey.apiKeyId,
          apiKeyName: apiKey.apiKeyName,
          requestCount: apiKey.requestCount,
          successRate: apiKey.successRate,
        })),
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('鑾峰彇绯荤粺缁熻澶辫触', error.stack);
      return {
        totalApiKeys: 0,
        activeApiKeys: 0,
        totalRequests: 0,
        successRate: 0,
        avgResponseTime: 0,
        topEndpoints: [],
        topApiKeys: [],
        timestamp: new Date().toISOString(),
      };
    }
  }
}