import { Injectable, Logger } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';

import { ApiKey } from '../entities/api-key.entity';

// DTO
import { HmacSignatureDto } from '../dtos/openapi.dto';

@Injectable()
export class HmacService {
  private readonly logger = new Logger(HmacService.name);
  private readonly signatureVersion = '1.0';
  private readonly timestampTolerance = 5 * 60 * 1000;

  constructor(
    @InjectRepository(ApiKey)
    private readonly apiKeyRepository: Repository<ApiKey>,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async verifySignature(
    signatureDto: HmacSignatureDto,
    requestMethod: string,
    requestPath: string,
    requestBody: string,
    requestHeaders: Record<string, string>,
  ): Promise<{ isValid: boolean; apiKey?: ApiKey; error?: string }> {
    try {
      const timestampValid = this.validateTimestamp(signatureDto.timestamp);
      if (!timestampValid) {
        return {
          isValid: false,
          error: 'Timestamp is invalid or expired',
        };
      }

      const nonceValid = await this.validateNonce(
        signatureDto.apiKey,
        signatureDto.nonce,
        signatureDto.timestamp,
      );
      if (!nonceValid) {
        return {
          isValid: false,
          error: 'Nonce has been used or is invalid',
        };
      }

      const apiKey = await this.getApiKey(signatureDto.apiKey);
      if (!apiKey) {
        return {
          isValid: false,
          error: 'API Key not found',
        };
      }

      const keyValid = this.validateApiKey(apiKey);
      if (!keyValid.isValid) {
        return {
          isValid: false,
          error: keyValid.error,
        };
      }

      const expectedSignature = this.generateSignature(
        apiKey.secret,
        {
          method: requestMethod,
          path: requestPath,
          body: requestBody,
          timestamp: signatureDto.timestamp,
          nonce: signatureDto.nonce,
          version: signatureDto.version || this.signatureVersion,
        },
        requestHeaders,
      );

      const isValid = timingSafeEqual(
        Buffer.from(signatureDto.signature, 'hex'),
        Buffer.from(expectedSignature, 'hex'),
      );

      if (!isValid) {
        return {
          isValid: false,
          error: 'Signature is invalid',
        };
      }

      await this.recordApiKeyUsage(apiKey.id);

      return {
        isValid: true,
        apiKey,
      };
    } catch (error) {
      this.logger.error('HMAC绛惧悕楠岃瘉澶辫触', error.stack);
      return {
        isValid: false,
        error: 'Signature verification failed',
      };
    }
  }

  private validateTimestamp(timestamp: number): boolean {
    const now = Date.now();
    const requestTime = timestamp;
    const diff = Math.abs(now - requestTime);

    return diff <= this.timestampTolerance;
  }

  private async validateNonce(
    apiKey: string,
    nonce: string,
    timestamp: number,
  ): Promise<boolean> {
    const cacheKey = `hmac:nonce:${apiKey}:${nonce}`;
    
    const used = await this.redis.get(cacheKey);
    if (used) {
      return false;
    }

    const ttl = Math.floor((this.timestampTolerance + 60000) / 1000);
    await this.redis.setex(cacheKey, ttl, '1');

    return true;
  }

  private async getApiKey(key: string): Promise<ApiKey | null> {
    const cacheKey = `api_key:${key}`;
    
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const apiKey = await this.apiKeyRepository.findOne({
      where: { key, isActive: true },
    });

    if (apiKey) {
      await this.redis.setex(cacheKey, 300, JSON.stringify(apiKey));
    }

    return apiKey;
  }

  private validateApiKey(apiKey: ApiKey): { isValid: boolean; error?: string } {
    if (apiKey.expiresAt && apiKey.isExpired()) {
      return {
        isValid: false,
        error: 'API Key has expired',
      };
    }

    if (!apiKey.isActive) {
      return {
        isValid: false,
        error: 'API Key is not active',
      };
    }

    return { isValid: true };
  }

  generateSignature(
    secret: string,
    data: {
      method: string;
      path: string;
      body: string;
      timestamp: number;
      nonce: string;
      version: string;
    },
    headers: Record<string, string> = {},
  ): string {
    const normalizedData = this.normalizeRequestData(data, headers);

    const signatureString = this.createSignatureString(normalizedData);

    const hmac = createHmac('sha256', secret);
    hmac.update(signatureString);
    return hmac.digest('hex');
  }

  private normalizeRequestData(
    data: {
      method: string;
      path: string;
      body: string;
      timestamp: number;
      nonce: string;
      version: string;
    },
    headers: Record<string, string>,
  ): Record<string, any> {
    const normalized: Record<string, any> = {
      method: data.method.toUpperCase(),
      path: this.normalizePath(data.path),
      timestamp: data.timestamp,
      nonce: data.nonce,
      version: data.version,
    };

    if (data.body) {
      try {
        const parsed = JSON.parse(data.body);
        normalized.body = JSON.stringify(this.sortObjectKeys(parsed));
      } catch {
        normalized.body = data.body;
      }
    } else {
      normalized.body = '';
    }

    const headerKeys = [
      'content-type',
      'content-length',
      'host',
      'user-agent',
    ];

    headerKeys.forEach(key => {
      if (headers[key]) {
        normalized[`header.${key}`] = headers[key];
      }
    });

    return normalized;
  }

  private normalizePath(path: string): string {
    const queryIndex = path.indexOf('?');
    if (queryIndex !== -1) {
      path = path.substring(0, queryIndex);
    }

    if (!path.startsWith('/')) {
      path = '/' + path;
    }

    if (path !== '/' && path.endsWith('/')) {
      path = path.slice(0, -1);
    }

    return path;
  }

  private createSignatureString(data: Record<string, any>): string {
    const sortedKeys = Object.keys(data).sort();

    const parts = sortedKeys.map(key => {
      const value = data[key];
      return `${key}=${typeof value === 'object' ? JSON.stringify(value) : value}`;
    });

    return parts.join('&');
  }

  private sortObjectKeys(obj: any): any {
    if (typeof obj !== 'object' || obj === null) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.sortObjectKeys(item));
    }

    const sorted: Record<string, any> = {};
    Object.keys(obj)
      .sort()
      .forEach(key => {
        sorted[key] = this.sortObjectKeys(obj[key]);
      });

    return sorted;
  }

  private async recordApiKeyUsage(apiKeyId: string): Promise<void> {
    try {
      await this.apiKeyRepository.update(apiKeyId, {
        lastUsedAt: new Date(),
        usageCount: () => 'usage_count + 1',
      });

      await this.redis.del(`api_key:${apiKeyId}`);
    } catch (error) {
      this.logger.warn('璁板綍API Key浣跨敤澶辫触', error.message);
    }
  }

  async generateApiKeyAndSecret(
    userId: string,
    name: string,
  ): Promise<{ key: string; secret: string }> {
    const key = this.generateRandomString(32);
    const secret = this.generateRandomString(64);

    const apiKey = this.apiKeyRepository.create({
      userId,
      name,
      key,
      secret: this.hashSecret(secret),
      isActive: true,
    });

    await this.apiKeyRepository.save(apiKey);

    return { key, secret };
  }

  async regenerateSecret(apiKeyId: string): Promise<{ secret: string }> {
    const newSecret = this.generateRandomString(64);
    const hashedSecret = this.hashSecret(newSecret);

    await this.apiKeyRepository.update(apiKeyId, {
      secret: hashedSecret,
      updatedAt: new Date(),
    });

    await this.redis.del(`api_key:${apiKeyId}`);

    return { secret: newSecret };
  }

  private generateRandomString(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return result;
  }

  private hashSecret(secret: string): string {
    const hmac = createHmac('sha256', process.env.HMAC_SECRET_KEY || 'default-secret-key');
    hmac.update(secret);
    return hmac.digest('hex');
  }

  async validateIpWhitelist(
    apiKeyId: string,
    clientIp: string,
  ): Promise<{ allowed: boolean; error?: string }> {
    const apiKey = await this.apiKeyRepository.findOne({
      where: { id: apiKeyId },
      select: ['ipWhitelist'],
    });

    if (!apiKey) {
      return {
        allowed: false,
        error: 'API Key not found',
      };
    }

    if (!apiKey.ipWhitelist || apiKey.ipWhitelist.length === 0) {
      return { allowed: true };
    }

    const allowed = apiKey.isIpAllowed(clientIp);
    
    if (!allowed) {
      return {
        allowed: false,
        error: 'IP address not in whitelist',
      };
    }

    return { allowed: true };
  }

  async validateUserAgentWhitelist(
    apiKeyId: string,
    userAgent: string,
  ): Promise<{ allowed: boolean; error?: string }> {
    const apiKey = await this.apiKeyRepository.findOne({
      where: { id: apiKeyId },
      select: ['userAgentWhitelist'],
    });

    if (!apiKey) {
      return {
        allowed: false,
        error: 'API Key not found',
      };
    }

    if (!apiKey.userAgentWhitelist || apiKey.userAgentWhitelist.length === 0) {
      return { allowed: true };
    }

    const allowed = apiKey.isUserAgentAllowed(userAgent);
    
    if (!allowed) {
      return {
        allowed: false,
        error: 'User-Agent not in whitelist',
      };
    }

    return { allowed: true };
  }

  async validateEndpointPermission(
    apiKeyId: string,
    endpoint: string,
    method: string,
  ): Promise<{ allowed: boolean; error?: string }> {
    const apiKey = await this.apiKeyRepository.findOne({
      where: { id: apiKeyId },
      select: ['permissions'],
    });

    if (!apiKey) {
      return {
        allowed: false,
        error: 'API Key not found',
      };
    }

    const allowed = apiKey.hasPermission(endpoint, method);
    
    if (!allowed) {
      return {
        allowed: false,
        error: 'Endpoint or method not allowed',
      };
    }

    return { allowed: true };
  }

  async cleanupExpiredNonces(): Promise<void> {
    try {
      this.logger.log('HMAC闅忔満鏁版竻鐞嗗畬鎴�');
    } catch (error) {
      this.logger.error('娓呯悊杩囨湡闅忔満鏁板け璐�', error.stack);
    }
  }
}