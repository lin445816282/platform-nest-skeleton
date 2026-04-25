import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { Cron, CronExpression } from '@nestjs/schedule';

import { IdempotencyKey } from '../entities/idempotency.entity';

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);
  private readonly defaultTtlSeconds = 24 * 60 * 60;

  constructor(
    @InjectRepository(IdempotencyKey)
    private readonly idempotencyRepository: Repository<IdempotencyKey>,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async createOrGetIdempotencyKey(
    key: string,
    apiKeyId: string,
    userId: string,
    endpoint: string,
    method: string,
    requestBody: string,
    queryParams: Record<string, any>,
    pathParams: Record<string, any>,
    ttlSeconds: number = this.defaultTtlSeconds,
  ): Promise<{
    exists: boolean;
    idempotencyKey?: IdempotencyKey;
    response?: {
      statusCode: number;
      body: string;
      headers: Record<string, string>;
      processingTimeMs: number;
    };
  }> {
    try {
      const cacheKey = `idempotency:${key}`;
      const cached = await this.redis.get(cacheKey);
      
      if (cached) {
        const cachedData = JSON.parse(cached);
        
        if (cachedData.status === 'completed') {
          return {
            exists: true,
            response: cachedData.response,
          };
        }
        
        if (cachedData.status === 'processing') {
          return {
            exists: true,
          };
        }
      }

      const existingKey = await this.idempotencyRepository.findOne({
        where: { key },
      });

      if (existingKey) {
        if (existingKey.isExpired()) {
          await this.idempotencyRepository.remove(existingKey);
          await this.redis.del(cacheKey);
        } else {
          const requestMatch = existingKey.isRequestMatch(
            endpoint,
            method,
            requestBody,
            queryParams,
            pathParams,
          );

          if (!requestMatch) {
            return {
              exists: false,
            };
          }

          if (existingKey.isDuplicateRequest()) {
            const responseInfo = existingKey.getResponseInfo();
            
            if (responseInfo) {
              await this.redis.setex(
                cacheKey,
                existingKey.getTtlSeconds(),
                JSON.stringify({
                  status: 'completed',
                  response: responseInfo,
                }),
              );

              return {
                exists: true,
                idempotencyKey: existingKey,
                response: responseInfo,
              };
            }

            return {
              exists: true,
              idempotencyKey: existingKey,
            };
          }

          if (existingKey.canRetry()) {
            existingKey.recordRetry();
            await this.idempotencyRepository.save(existingKey);
            
            return {
              exists: false,
              idempotencyKey: existingKey,
            };
          }

          return {
            exists: true,
            idempotencyKey: existingKey,
          };
        }
      }

      const requestHash = IdempotencyKey.calculateRequestHash(
        endpoint,
        method,
        requestBody,
        queryParams,
        pathParams,
      );

      const expiresAt = new Date();
      expiresAt.setSeconds(expiresAt.getSeconds() + ttlSeconds);

      const idempotencyKey = this.idempotencyRepository.create({
        key,
        apiKeyId,
        userId,
        endpoint,
        method,
        requestHash,
        requestBody,
        status: 'pending',
        expiresAt,
      });

      await this.idempotencyRepository.save(idempotencyKey);

      await this.redis.setex(
        cacheKey,
        ttlSeconds,
        JSON.stringify({
          status: 'pending',
          id: idempotencyKey.id,
        }),
      );

      return {
        exists: false,
        idempotencyKey,
      };
    } catch (error) {
      this.logger.error('鍒涘缓鎴栬幏鍙栧箓绛夋€ey澶辫触', error.stack);
      throw error;
    }
  }

  async markAsProcessing(idempotencyKeyId: string): Promise<void> {
    try {
      const idempotencyKey = await this.idempotencyRepository.findOne({
        where: { id: idempotencyKeyId },
      });

      if (!idempotencyKey) {
        throw new Error('Idempotency key not found');
      }

      idempotencyKey.markAsProcessing();
      await this.idempotencyRepository.save(idempotencyKey);

      const cacheKey = `idempotency:${idempotencyKey.key}`;
      await this.redis.setex(
        cacheKey,
        idempotencyKey.getTtlSeconds(),
        JSON.stringify({
          status: 'processing',
          id: idempotencyKey.id,
        }),
      );
    } catch (error) {
      this.logger.error('鏍囪骞傜瓑鎬ey涓哄鐞嗕腑澶辫触', error.stack);
      throw error;
    }
  }

  async markAsCompleted(
    idempotencyKeyId: string,
    statusCode: number,
    responseBody: string,
    responseHeaders: Record<string, string>,
    processingTimeMs: number,
  ): Promise<void> {
    try {
      const idempotencyKey = await this.idempotencyRepository.findOne({
        where: { id: idempotencyKeyId },
      });

      if (!idempotencyKey) {
        throw new Error('Idempotency key not found');
      }

      idempotencyKey.markAsCompleted(
        statusCode,
        responseBody,
        responseHeaders,
        processingTimeMs,
      );

      await this.idempotencyRepository.save(idempotencyKey);

      const cacheKey = `idempotency:${idempotencyKey.key}`;
      await this.redis.setex(
        cacheKey,
        idempotencyKey.getTtlSeconds(),
        JSON.stringify({
          status: 'completed',
          response: {
            statusCode,
            body: responseBody,
            headers: responseHeaders,
            processingTimeMs,
          },
        }),
      );
    } catch (error) {
      this.logger.error('鏍囪骞傜瓑鎬ey涓哄畬鎴愬け璐�', error.stack);
      throw error;
    }
  }

  async markAsFailed(
    idempotencyKeyId: string,
    error: Error,
    processingTimeMs: number,
  ): Promise<void> {
    try {
      const idempotencyKey = await this.idempotencyRepository.findOne({
        where: { id: idempotencyKeyId },
      });

      if (!idempotencyKey) {
        throw new Error('Idempotency key not found');
      }

      idempotencyKey.markAsFailed(error, processingTimeMs);
      await this.idempotencyRepository.save(idempotencyKey);

      const cacheKey = `idempotency:${idempotencyKey.key}`;
      await this.redis.setex(
        cacheKey,
        idempotencyKey.getTtlSeconds(),
        JSON.stringify({
          status: 'failed',
          error: error.message,
        }),
      );
    } catch (error) {
      this.logger.error('鏍囪骞傜瓑鎬ey涓哄け璐ュけ璐�', error.stack);
      throw error;
    }
  }

  async getIdempotencyKey(key: string): Promise<IdempotencyKey | null> {
    try {
      return await this.idempotencyRepository.findOne({
        where: { key },
      });
    } catch (error) {
      this.logger.error('鑾峰彇骞傜瓑鎬ey璇︽儏澶辫触', error.stack);
      throw error;
    }
  }

  async deleteIdempotencyKey(key: string): Promise<void> {
    try {
      const idempotencyKey = await this.idempotencyRepository.findOne({
        where: { key },
      });

      if (idempotencyKey) {
        await this.idempotencyRepository.remove(idempotencyKey);
      }

      await this.redis.del(`idempotency:${key}`);
    } catch (error) {
      this.logger.error('鍒犻櫎骞傜瓑鎬ey澶辫触', error.stack);
      throw error;
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredKeys(): Promise<void> {
    try {
      this.logger.log('寮€濮嬫竻鐞嗚繃鏈熺殑骞傜瓑鎬ey');

      const cutoffTime = new Date();
      cutoffTime.setHours(cutoffTime.getHours() - 24);

      const expiredKeys = await this.idempotencyRepository
        .createQueryBuilder('key')
        .where('key.expires_at < :cutoffTime', { cutoffTime })
        .orWhere('key.status = :status', { status: 'completed' })
        .getMany();

      if (expiredKeys.length === 0) {
        this.logger.log('娌℃湁闇€瑕佹竻鐞嗙殑骞傜瓑鎬ey');
        return;
      }

      const ids = expiredKeys.map(key => key.id);
      await this.idempotencyRepository.delete(ids);

      const cacheKeys = expiredKeys.map(key => `idempotency:${key.key}`);
      if (cacheKeys.length > 0) {
        await this.redis.del(...cacheKeys);
      }

      this.logger.log(`娓呯悊瀹屾垚锛屽叡娓呯悊 ${expiredKeys.length} 涓箓绛夋€ey`);
    } catch (error) {
      this.logger.error('娓呯悊杩囨湡鐨勫箓绛夋€ey澶辫触', error.stack);
    }
  }

  async getStatistics(): Promise<{
    total: number;
    pending: number;
    processing: number;
    completed: number;
    failed: number;
    expired: number;
  }> {
    try {
      const stats = await this.idempotencyRepository
        .createQueryBuilder('key')
        .select([
          'COUNT(*) as total',
          'SUM(CASE WHEN key.status = "pending" THEN 1 ELSE 0 END) as pending',
          'SUM(CASE WHEN key.status = "processing" THEN 1 ELSE 0 END) as processing',
          'SUM(CASE WHEN key.status = "completed" THEN 1 ELSE 0 END) as completed',
          'SUM(CASE WHEN key.status = "failed" THEN 1 ELSE 0 END) as failed',
          'SUM(CASE WHEN key.expires_at < NOW() THEN 1 ELSE 0 END) as expired',
        ])
        .getRawOne();

      return {
        total: parseInt(stats?.total || '0'),
        pending: parseInt(stats?.pending || '0'),
        processing: parseInt(stats?.processing || '0'),
        completed: parseInt(stats?.completed || '0'),
        failed: parseInt(stats?.failed || '0'),
        expired: parseInt(stats?.expired || '0'),
      };
    } catch (error) {
      this.logger.error('鑾峰彇骞傜瓑鎬ey缁熻澶辫触', error.stack);
      return {
        total: 0,
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0,
        expired: 0,
      };
    }
  }

  async validateIdempotencyKey(
    key: string,
    endpoint: string,
    method: string,
    requestBody: string,
    queryParams: Record<string, any>,
    pathParams: Record<string, any>,
  ): Promise<{
    valid: boolean;
    exists: boolean;
    isDuplicate: boolean;
    canRetry: boolean;
    idempotencyKey?: IdempotencyKey;
  }> {
    try {
      const idempotencyKey = await this.getIdempotencyKey(key);
      
      if (!idempotencyKey) {
        return {
          valid: true,
          exists: false,
          isDuplicate: false,
          canRetry: false,
        };
      }

      if (idempotencyKey.isExpired()) {
        await this.deleteIdempotencyKey(key);
        return {
          valid: true,
          exists: false,
          isDuplicate: false,
          canRetry: false,
        };
      }

      const requestMatch = idempotencyKey.isRequestMatch(
        endpoint,
        method,
        requestBody,
        queryParams,
        pathParams,
      );

      if (!requestMatch) {
        return {
          valid: false,
          exists: true,
          isDuplicate: false,
          canRetry: false,
          idempotencyKey,
        };
      }

      const isDuplicate = idempotencyKey.isDuplicateRequest();
      const canRetry = idempotencyKey.canRetry();

      return {
        valid: true,
        exists: true,
        isDuplicate,
        canRetry,
        idempotencyKey,
      };
    } catch (error) {
      this.logger.error('楠岃瘉骞傜瓑鎬ey澶辫触', error.stack);
      return {
        valid: false,
        exists: false,
        isDuplicate: false,
        canRetry: false,
      };
    }
  }

  async batchCleanup(priority: number = 0): Promise<number> {
    try {
      const query = this.idempotencyRepository
        .createQueryBuilder('key')
        .where('1 = 1');

      switch (priority) {
        case 1:
          query.andWhere('key.expires_at < NOW()');
          break;
        case 2:
          query.andWhere('key.status = :status', { status: 'failed' });
          break;
        case 3:
          query.andWhere('key.status = :status', { status: 'completed' });
          break;
        default:
          query.andWhere(
            '(key.expires_at < NOW() OR key.status IN (:...statuses))',
            { statuses: ['completed', 'failed'] },
          );
      }

      query.limit(1000);

      const keysToDelete = await query.getMany();

      if (keysToDelete.length === 0) {
        return 0;
      }

      const ids = keysToDelete.map(key => key.id);
      await this.idempotencyRepository.delete(ids);

      const cacheKeys = keysToDelete.map(key => `idempotency:${key.key}`);
      if (cacheKeys.length > 0) {
        await this.redis.del(...cacheKeys);
      }

      return keysToDelete.length;
    } catch (error) {
      this.logger.error('鎵归噺娓呯悊骞傜瓑鎬ey澶辫触', error.stack);
      return 0;
    }
  }
}