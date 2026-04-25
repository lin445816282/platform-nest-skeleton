// @ts-nocheck

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { ApiKeyService } from '../services/api-key.service';
import { IdempotencyService } from '../services/idempotency.service';
import { RateLimitService } from '../services/rate-limit.service';

@Injectable()
export class HmacAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly apiKeyService: ApiKeyService,
    private readonly idempotencyService: IdempotencyService,
    private readonly rateLimitService: RateLimitService,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const requiredScopes = this.reflector.get<string[]>('scopes', context.getHandler()) || [];

    const headers = this.validateHeaders(request);

    this.validateTimestamp(headers.timestamp);

    await this.validateNonce(headers.appKey, headers.nonce);

    const apiKey = await this.apiKeyService.findByAppKey(headers.appKey);
    if (!apiKey) {
      throw new UnauthorizedException('鏃犳晥鐨勫簲鐢↘ey');
    }

    if (!apiKey.isValid()) {
      throw new ForbiddenException('API Key鏃犳晥鎴栧凡杩囨湡');
    }

    const clientIp = this.getClientIp(request);
    if (!apiKey.isIpAllowed(clientIp)) {
      throw new ForbiddenException('IP鍦板潃涓嶅湪鐧藉悕鍗曚腑');
    }

    const isValidSignature = this.validateSignature(
      apiKey,
      request.method,
      request.path,
      headers.timestamp,
      headers.nonce,
      headers.signature,
      request.body,
    );

    if (!isValidSignature) {
      throw new UnauthorizedException('绛惧悕楠岃瘉澶辫触');
    }

    if (requiredScopes.length > 0) {
      const hasScope = requiredScopes.some(scope => apiKey.hasScope(scope));
      if (!hasScope) {
        throw new ForbiddenException('鏉冮檺涓嶈冻');
      }
    }

    await this.validateRateLimit(apiKey, clientIp);

    await this.validateConcurrentLimit(apiKey);

    await this.validateQuota(apiKey);

    const idempotencyKey = request.headers['x-idempotency-key'] as string;
    if (idempotencyKey) {
      await this.handleIdempotency(apiKey.id, idempotencyKey, request);
    }

    request['apiKey'] = apiKey;
    request['clientIp'] = clientIp;
    request['idempotencyKey'] = idempotencyKey;

    return true;
  }

  private validateHeaders(request: Request): {
    appKey: string;
    timestamp: number;
    nonce: string;
    signature: string;
  } {
    const appKey = request.headers['x-app-key'] as string;
    const timestamp = request.headers['x-timestamp'] as string;
    const nonce = request.headers['x-nonce'] as string;
    const signature = request.headers['x-signature'] as string;

    if (!appKey || !timestamp || !nonce || !signature) {
      throw new BadRequestException('缂哄皯蹇呰鐨勮璇佸ご淇℃伅');
    }

    const timestampNum = parseInt(timestamp, 10);
    if (isNaN(timestampNum)) {
      throw new BadRequestException('鏃堕棿鎴虫牸寮忎笉姝ｇ‘');
    }

    if (!/^ak_[a-f0-9]{32}$/.test(appKey)) {
      throw new BadRequestException('搴旂敤Key鏍煎紡涓嶆纭�');
    }

    if (!/^[a-zA-Z0-9]{8,32}$/.test(nonce)) {
      throw new BadRequestException('闅忔満瀛楃涓叉牸寮忎笉姝ｇ‘');
    }

    if (!/^[a-f0-9]{64}$/.test(signature)) {
      throw new BadRequestException('绛惧悕鏍煎紡涓嶆纭�');
    }

    return {
      appKey,
      timestamp: timestampNum,
      nonce,
      signature,
    };
  }

  private validateTimestamp(timestamp: number): void {
    const now = Date.now();
    const timeDiff = Math.abs(now - timestamp);

    if (timeDiff > 5 * 60 * 1000) {
      throw new BadRequestException('璇锋眰宸茶繃鏈�');
    }
  }

  private async validateNonce(appKey: string, nonce: string): Promise<void> {
    const nonceKey = `nonce:${appKey}:${nonce}`;
    const exists = await this.redis.exists(nonceKey);

    if (exists) {
      throw new BadRequestException('閲嶅鐨勯殢鏈哄瓧绗︿覆');
    }

    await this.redis.setex(nonceKey, 300, '1');
  }

  private getClientIp(request: Request): string {
    const xForwardedFor = request.headers['x-forwarded-for'] as string;
    if (xForwardedFor) {
      return xForwardedFor.split(',')[0].trim();
    }
    return request.ip || 'unknown';
  }

  private validateSignature(
    apiKey: any,
    method: string,
    path: string,
    timestamp: number,
    nonce: string,
    signature: string,
    body?: any,
  ): boolean {
    try {
      const bodyString = body ? JSON.stringify(body) : '';
      return apiKey.verifySignature(method, path, timestamp, nonce, signature, bodyString);
    } catch (error) {
      return false;
    }
  }

  private async validateRateLimit(apiKey: any, clientIp: string): Promise<void> {
    const isLimited = await this.rateLimitService.checkRateLimit(
      apiKey.id,
      clientIp,
      apiKey.rateLimit,
    );

    if (isLimited) {
      throw new ForbiddenException('璇锋眰杩囦簬棰戠箒锛岃绋嶅悗閲嶈瘯');
    }
  }

  private async validateConcurrentLimit(apiKey: any): Promise<void> {
    const concurrentKey = `concurrent:${apiKey.id}`;
    const currentCount = await this.redis.incr(concurrentKey);

    if (currentCount === 1) {
      await this.redis.expire(concurrentKey, 60);
    }

    if (currentCount > apiKey.concurrentLimit) {
      await this.redis.decr(concurrentKey);
      throw new ForbiddenException('骞跺彂璇锋眰鏁拌秴杩囬檺鍒�');
    }

    const request = this.getCurrentRequest();
    request['concurrentKey'] = concurrentKey;
  }

  private async validateQuota(apiKey: any): Promise<void> {
    if (apiKey.quotaUsed >= apiKey.monthlyQuota) {
      throw new ForbiddenException('鏈堝害閰嶉宸茬敤瀹�');
    }
  }

  private async handleIdempotency(
    apiKeyId: string,
    idempotencyKey: string,
    request: Request,
  ): Promise<void> {
    const idempotencyRecord = await this.idempotencyService.findByKey(apiKeyId, idempotencyKey);

    if (idempotencyRecord) {
      if (idempotencyRecord.isExpired()) {
        throw new BadRequestException('骞傜瓑閿凡杩囨湡');
      }

      if (idempotencyRecord.status === 'completed') {
        const cachedResponse = idempotencyRecord.getCachedResponse();
        if (cachedResponse) {
          throw new IdempotentResponseException(cachedResponse);
        }
      }

      if (idempotencyRecord.status === 'processing') {
        throw new ForbiddenException('璇锋眰姝ｅ湪澶勭悊涓紝璇峰嬁閲嶅鎻愪氦');
      }

      if (idempotencyRecord.status === 'failed' && idempotencyRecord.canRetry()) {
        await this.idempotencyService.retry(idempotencyRecord.id);
      } else {
        throw new ForbiddenException('骞傜瓑璇锋眰澶勭悊澶辫触锛屾棤娉曢噸璇�');
      }
    } else {
      const paramsHash = this.calculateParamsHash(request.query);
      const bodyHash = request.body ? this.calculateBodyHash(request.body) : null;

      await this.idempotencyService.create({
        apiKeyId,
        key: idempotencyKey,
        method: request.method,
        path: request.path,
        paramsHash,
        bodyHash,
      });
    }

    request['isIdempotent'] = true;
    request['idempotencyRecord'] = idempotencyRecord;
  }

  private calculateParamsHash(params: any): string {
    const crypto = require('crypto');
    const paramsString = JSON.stringify(params || {});
    return crypto.createHash('sha256').update(paramsString).digest('hex');
  }

  private calculateBodyHash(body: any): string {
    const crypto = require('crypto');
    const bodyString = JSON.stringify(body);
    return crypto.createHash('sha256').update(bodyString).digest('hex');
  }

  private getCurrentRequest(): any {
    return {};
  }
}

export class IdempotentResponseException extends Error {
  constructor(
    public readonly response: {
      status: number;
      headers: Record<string, string>;
      body: any;
      contentType: string;
    },
  ) {
    super('Idempotent response');
    this.name = 'IdempotentResponseException';
  }
}

export function DecrementConcurrent() {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const request = args[0]?.req || args[0];
      
      try {
        const result = await originalMethod.apply(this, args);
        
        if (request?.concurrentKey) {
          const redis = this.redis || (this as any).redisService?.redis;
          if (redis) {
            await redis.decr(request.concurrentKey);
          }
        }
        
        return result;
      } catch (error) {
        if (request?.concurrentKey) {
          const redis = this.redis || (this as any).redisService?.redis;
          if (redis) {
            await redis.decr(request.concurrentKey);
          }
        }
        throw error;
      }
    };

    return descriptor;
  };
}