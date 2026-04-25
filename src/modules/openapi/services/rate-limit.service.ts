import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { Cron, CronExpression } from '@nestjs/schedule';

import { ApiKey } from '../entities/api-key.entity';

// DTO
import { RateLimitInfoDto, RateLimitResponseDto } from '../dtos/openapi.dto';

@Injectable()
export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name);

  constructor(
    @InjectRepository(ApiKey)
    private readonly apiKeyRepository: Repository<ApiKey>,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async checkRateLimit(
    apiKeyId: string,
    userId: string,
    clientIp: string,
    endpoint: string,
  ): Promise<{
    allowed: boolean;
    limits: RateLimitResponseDto;
    error?: string;
  }> {
    try {
      const limits: RateLimitResponseDto = {
        apiKey: await this.checkApiKeyRateLimit(apiKeyId),
        ip: await this.checkIpRateLimit(clientIp),
        endpoint: await this.checkEndpointRateLimit(endpoint),
        user: await this.checkUserRateLimit(userId),
      };

       const exceededLimits = Object.entries(limits).filter(
        ([, limit]) => limit.exceeded,
      );

      if (exceededLimits.length > 0) {
        const exceededNames = exceededLimits.map(([name]) => name).join(', ');
        return {
          allowed: false,
          limits,
          error: `Rate limit exceeded for: ${exceededNames}`,
        };
      }

      return {
        allowed: true,
        limits,
      };
    } catch (error) {
      this.logger.error('濠碘槅鍋€閸嬫捇鏌＄仦璇插姦闁逞屽墰閸犳挸顔忔總鍛娾挃闁归偊鍓欓悡鎴濐熆閹壆绨块悷娆欐嫹', (error as any).stack);
      return {
        allowed: false,
        limits: this.getDefaultLimits(),
        error: 'Rate limit check failed',
      };
    }
  }

  private async checkApiKeyRateLimit(apiKeyId: string): Promise<RateLimitInfoDto> {
    if (!apiKeyId) {
      return this.getUnlimitedRateLimit();
    }

    try {
      const apiKey = await this.apiKeyRepository.findOne({
        where: { id: apiKeyId },
        select: ['rateLimit', 'rateLimitWindow'],
      });

      if (!apiKey) {
        return this.getUnlimitedRateLimit();
      }

      const limit = apiKey.rateLimit || 1000;
      const window = apiKey.rateLimitWindow || 60;

      return await this.checkRateLimitWithRedis(
        `rate_limit:api_key:${apiKeyId}`,
        limit,
        window,
      );
    } catch (error) {
      this.logger.warn('濠碘槅鍋€閸嬫捇鏌″畝濠冾€怭I Key闂備緡鍋嗛崰鎾愁啅婵傚憡鈷旈柟閭﹀墮閻撴垵顭块幆鎵翱閻熸瑱鎷', error.message);
      return this.getUnlimitedRateLimit();
    }
  }

  private async checkIpRateLimit(clientIp: string): Promise<RateLimitInfoDto> {
    const limit = parseInt(process.env.RATE_LIMIT_IP || '100');
    const window = parseInt(process.env.RATE_LIMIT_IP_WINDOW || '60');

    return await this.checkRateLimitWithRedis(
      `rate_limit:ip:${clientIp}`,
      limit,
      window,
    );
  }

  private async checkEndpointRateLimit(endpoint: string): Promise<RateLimitInfoDto> {
     let limit = 100;
    let window = 60;

    if (endpoint.includes('/auth/')) {
            limit = 10; window = 60;
    } else if (endpoint.includes('/export/')) {
            limit = 5; window = 300;
    } else if (endpoint.includes('/dashboard/')) {
      limit = 50;
      window = 60;
    }

    return await this.checkRateLimitWithRedis(
      `rate_limit:endpoint:${endpoint}`,
      limit,
      window,
    );
  }

  private async checkUserRateLimit(userId: string): Promise<RateLimitInfoDto> {
    if (!userId) {
      return this.getUnlimitedRateLimit();
    }

    const limit = parseInt(process.env.RATE_LIMIT_USER || '500');
    const window = parseInt(process.env.RATE_LIMIT_USER_WINDOW || '60');

    return await this.checkRateLimitWithRedis(
      `rate_limit:user:${userId}`,
      limit,
      window,
    );
  }

  private async checkRateLimitWithRedis(
    key: string,
    limit: number,
    window: number,
  ): Promise<RateLimitInfoDto> {
    try {
      const now = Math.floor(Date.now() / 1000);
      const currentWindow = Math.floor(now / window);
      const redisKey = `${key}:${currentWindow}`;

      const currentCount = await this.redis.incr(redisKey);
      
      if (currentCount === 1) {
        await this.redis.expire(redisKey, window * 2);
      }

      const resetTime = (currentWindow + 1) * window;
      const resetIn = resetTime - now;

       const exceeded = currentCount > limit;

      return {
        current: currentCount,
        limit,
        resetIn,
        window,
        exceeded,
      };
    } catch (error) {
      this.logger.warn('Redis闂備緡鍋嗛崰鎾愁啅婵傚憡鈷旈柟閭﹀墮閻撴垶淇婇鐔蜂壕闂佸搫琚崕閬嶅Φ閹寸姵瀚?', error.message);
      return this.getUnlimitedRateLimit();
    }
  }

  private getUnlimitedRateLimit(): RateLimitInfoDto {
    return {
      current: 0,
      limit: Number.MAX_SAFE_INTEGER,
      resetIn: 0,
      window: 60,
      exceeded: false,
    };
  }

  private getDefaultLimits(): RateLimitResponseDto {
    return {
      apiKey: this.getUnlimitedRateLimit(),
      ip: this.getUnlimitedRateLimit(),
      endpoint: this.getUnlimitedRateLimit(),
      user: this.getUnlimitedRateLimit(),
    };
  }

  async recordRequest(
    apiKeyId: string,
    userId: string,
    clientIp: string,
    endpoint: string,
  ): Promise<void> {
    try {
      await Promise.all([
        this.recordApiKeyRequest(apiKeyId),
        this.recordIpRequest(clientIp),
        this.recordEndpointRequest(endpoint),
        this.recordUserRequest(userId),
      ]);
    } catch (error) {
      this.logger.warn('闁荤姳鐒﹀妯肩礊瀹ュ洦瀚氶梺鍨儑濠€鏉戭熆閹壆绨块悷娆欐嫹', error.message);
    }
  }

  private async recordApiKeyRequest(apiKeyId: string): Promise<void> {
    if (!apiKeyId) return;

    try {
      const apiKey = await this.apiKeyRepository.findOne({
        where: { id: apiKeyId },
        select: ['rateLimitWindow'],
      });

      if (!apiKey) return;

      const window = apiKey.rateLimitWindow || 60;
      await this.recordRequestWithRedis(`rate_limit:api_key:${apiKeyId}`, window);
    } catch (error) {
      this.logger.warn('闁荤姳鐒﹀妯肩礊瀹€鐢圛 Key闁荤姴娲弨閬嶆儑閻楀牆绶為弶鍫亯琚', error.message);
    }
  }

  private async recordIpRequest(clientIp: string): Promise<void> {
    const window = parseInt(process.env.RATE_LIMIT_IP_WINDOW || '60');
    await this.recordRequestWithRedis(`rate_limit:ip:${clientIp}`, window);
  }

  private async recordEndpointRequest(endpoint: string): Promise<void> {
    let window = 60;

    if (endpoint.includes('/auth/')) {
      window = 60;
    } else if (endpoint.includes('/export/')) {
      window = 300;
    }

    await this.recordRequestWithRedis(`rate_limit:endpoint:${endpoint}`, window);
  }

  private async recordUserRequest(userId: string): Promise<void> {
    if (!userId) return;

    const window = parseInt(process.env.RATE_LIMIT_USER_WINDOW || '60');
    await this.recordRequestWithRedis(`rate_limit:user:${userId}`, window);
  }

  private async recordRequestWithRedis(key: string, window: number): Promise<void> {
    try {
      const now = Math.floor(Date.now() / 1000);
      const currentWindow = Math.floor(now / window);
      const redisKey = `${key}:${currentWindow}`;

      await this.redis.incr(redisKey);
      
      const ttl = await this.redis.ttl(redisKey);
      if (ttl === -1) {
        await this.redis.expire(redisKey, window * 2);
      }
    } catch (error) {
      this.logger.warn('Redis闁荤姳鐒﹀妯肩礊瀹ュ洦瀚氶梺鍨儑濠€鏉戭熆閹壆绨块悷娆欐嫹', error.message);
    }
  }

  async getRateLimitStats(): Promise<{
    totalRequests: number;
    rateLimitedRequests: number;
    topLimitedApiKeys: Array<{ apiKeyId: string; count: number }>;
    topLimitedIps: Array<{ ip: string; count: number }>;
    topLimitedEndpoints: Array<{ endpoint: string; count: number }>;
  }> {
    try {
       const pattern = 'rate_limit:*:*';
      const keys = await this.redis.keys(pattern);

      const stats = {
        totalRequests: 0,
        rateLimitedRequests: 0,
        topLimitedApiKeys: [] as Array<{ apiKeyId: string; count: number }>,
        topLimitedIps: [] as Array<{ ip: string; count: number }>,
        topLimitedEndpoints: [] as Array<{ endpoint: string; count: number }>,
      };

       const apiKeyCounts: Record<string, number> = {};
      const ipCounts: Record<string, number> = {};
      const endpointCounts: Record<string, number> = {};

      for (const key of keys) {
        const count = parseInt(await this.redis.get(key) || '0');
        stats.totalRequests += count;

         if (key.startsWith('rate_limit:api_key:')) {
          const apiKeyId = key.split(':')[2];
          apiKeyCounts[apiKeyId] = (apiKeyCounts[apiKeyId] || 0) + count;
        } else if (key.startsWith('rate_limit:ip:')) {
          const ip = key.split(':')[2];
          ipCounts[ip] = (ipCounts[ip] || 0) + count;
        } else if (key.startsWith('rate_limit:endpoint:')) {
          const endpoint = key.split(':').slice(2).join(':');
          endpointCounts[endpoint] = (endpointCounts[endpoint] || 0) + count;
        }
      }

       stats.topLimitedApiKeys = Object.entries(apiKeyCounts)
        .map(([apiKeyId, count]) => ({ apiKeyId, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      stats.topLimitedIps = Object.entries(ipCounts)
        .map(([ip, count]) => ({ ip, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      stats.topLimitedEndpoints = Object.entries(endpointCounts)
        .map(([endpoint, count]) => ({ endpoint, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return stats;
    } catch (error) {
      this.logger.error('闂佸吋鍎抽崲鑼躲亹閸ヮ剚鐒婚柣鏂挎惈閼烘娊姊婚崟顒€濮囬柛鈺傤殘缁辨帡鎮㈠ú璇叉倎婵犮垺鍎肩划鍓ф喆閿燂拷', (error as any).stack);
      return {
        totalRequests: 0,
        rateLimitedRequests: 0,
        topLimitedApiKeys: [],
        topLimitedIps: [],
        topLimitedEndpoints: [],
      };
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredRateLimits(): Promise<void> {
    try {
      this.logger.log('Cleaning expired rate limit entries');

      const pattern = 'rate_limit:*:*';
      const allKeys = await this.redis.keys(pattern);

      let cleanedCount = 0;

      for (const key of allKeys) {
        const ttl = await this.redis.ttl(key);
        
        if (ttl < 0) {
          await this.redis.del(key);
          cleanedCount++;
        }
      }

      this.logger.log(`Cleaned ${cleanedCount} old rate limit entries`);
    } catch (error) {
      this.logger.error('Failed to cleanup expired rate limits', (error as any).stack);
    }
  }

  async existsRateLimit(pattern: string): Promise<boolean> {
    try {
      const keys = await this.redis.keys(pattern);

      if (keys.length === 0) {
        return false;
      }

      await this.redis.del(...keys);
      return true;
    } catch (error) {
      this.logger.error('Failed to check rate limit existence', (error as any).stack);
      return false;
    }
  }

  async getCurrentRateLimits(
    apiKeyId: string,
    userId: string,
    clientIp: string,
    endpoint: string,
  ): Promise<RateLimitResponseDto> {
    return {
      apiKey: await this.checkApiKeyRateLimit(apiKeyId),
      ip: await this.checkIpRateLimit(clientIp),
      endpoint: await this.checkEndpointRateLimit(endpoint),
      user: await this.checkUserRateLimit(userId),
    };
  }

  async checkDegradation(
    endpoint: string,
    currentLoad: number,
  ): Promise<{
    needsDegradation: boolean;
    suggestedLimit?: number;
    suggestedWindow?: number;
  }> {
    try {
      const currentRate = await this.getEndpointCurrentRate(endpoint);
      
       const degradationThreshold = parseFloat(process.env.RATE_LIMIT_DEGRADATION_THRESHOLD || '0.8');
      const loadFactor = currentLoad / 100;
      
      const needsDegradation = currentRate > 0 && loadFactor > degradationThreshold;

      if (needsDegradation) {
         const baseLimit = this.getBaseLimitForEndpoint(endpoint);
        const suggestedLimit = Math.max(1, Math.floor(baseLimit * (1 - loadFactor)));
        const suggestedWindow = Math.min(300, Math.floor(60 * (1 + loadFactor)));

        return {
          needsDegradation: true,
          suggestedLimit,
          suggestedWindow,
        };
      }

      return {
        needsDegradation: false,
      };
    } catch (error) {
      this.logger.warn('濠碘槅鍋€閸嬫捇鏌＄仦璇插姦婵￠箖顥撻惀顏囶樄婵炴捁娉涙晥闁稿本鍝庢禍濂告偣閿燂拷?', error.message);
      return {
        needsDegradation: false,
      };
    }
  }

  private async getEndpointCurrentRate(endpoint: string): Promise<number> {
    try {
      const pattern = `rate_limit:endpoint:${endpoint}:*`;
      const keys = await this.redis.keys(pattern);

      if (keys.length === 0) {
        return 0;
      }

      const counts = await this.redis.mget(...keys);
      const total = counts.reduce((sum, count) => sum + parseInt(count || '0'), 0);

      const windowCount = keys.length;
      return total / windowCount;
    } catch (error) {
      return 0;
    }
  }

  private getBaseLimitForEndpoint(endpoint: string): number {
    if (endpoint.includes('/auth/')) {
      return 10;
    } else if (endpoint.includes('/export/')) {
      return 5;
    } else if (endpoint.includes('/dashboard/')) {
      return 50;
    }
    return 100;
  }
}
