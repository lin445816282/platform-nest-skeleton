import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsArray,
  IsNumber,
  IsBoolean,
  IsDateString,
  IsObject,
  IsIn,
  MinLength,
  MaxLength,
  IsInt,
  Min,
  Max,
  IsEmail,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';


export class ApiKeyCreateDto {
  @ApiProperty({ description: 'API Key鍚嶇О' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: '鏉冮檺閰嶇疆' })
  @IsOptional()
  @IsObject()
  permissions?: {
    endpoints?: string[];
    methods?: string[];
    rateLimit?: number;
    expiresAt?: string;
  };

  @ApiPropertyOptional({ description: '閫熺巼闄愬埗锛堟瘡鍒嗛挓锛�', default: 1000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100000)
  rateLimit?: number = 1000;

  @ApiPropertyOptional({ description: '閫熺巼闄愬埗绐楀彛锛堢锛�', default: 60 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3600)
  rateLimitWindow?: number = 60;

  @ApiPropertyOptional({ description: '杩囨湡鏃堕棿' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: 'IP鐧藉悕鍗�' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ipWhitelist?: string[];

  @ApiPropertyOptional({ description: 'User-Agent鐧藉悕鍗�' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userAgentWhitelist?: string[];

  @ApiPropertyOptional({ description: '鍏冩暟鎹�' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class ApiKeyUpdateDto {
  @ApiPropertyOptional({ description: 'API Key鍚嶇О' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ description: '鏉冮檺閰嶇疆' })
  @IsOptional()
  @IsObject()
  permissions?: {
    endpoints?: string[];
    methods?: string[];
    rateLimit?: number;
    expiresAt?: string;
  };

  @ApiPropertyOptional({ description: '閫熺巼闄愬埗锛堟瘡鍒嗛挓锛�' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100000)
  rateLimit?: number;

  @ApiPropertyOptional({ description: '閫熺巼闄愬埗绐楀彛锛堢锛�' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3600)
  rateLimitWindow?: number;

  @ApiPropertyOptional({ description: '杩囨湡鏃堕棿' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: '鏄惁婵€娲�' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'IP鐧藉悕鍗�' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ipWhitelist?: string[];

  @ApiPropertyOptional({ description: 'User-Agent鐧藉悕鍗�' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userAgentWhitelist?: string[];

  @ApiPropertyOptional({ description: '鍏冩暟鎹�' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class ApiKeyResponseDto {
  @ApiProperty({ description: 'API Key ID' })
  id: string;

  @ApiProperty({ description: '鐢ㄦ埛ID' })
  userId: string;

  @ApiProperty({ description: 'API Key鍚嶇О' })
  name: string;

  @ApiProperty({ description: 'API Key鍊�' })
  key: string;

  @ApiProperty({ description: '鏉冮檺閰嶇疆' })
  permissions: {
    endpoints?: string[];
    methods?: string[];
    rateLimit?: number;
    expiresAt?: string;
  };

  @ApiProperty({ description: '閫熺巼闄愬埗锛堟瘡鍒嗛挓锛�' })
  rateLimit: number;

  @ApiProperty({ description: '閫熺巼闄愬埗绐楀彛锛堢锛�' })
  rateLimitWindow: number;

  @ApiProperty({ description: '杩囨湡鏃堕棿' })
  expiresAt: Date;

  @ApiProperty({ description: '鏈€鍚庝娇鐢ㄦ椂闂�' })
  lastUsedAt: Date;

  @ApiProperty({ description: '浣跨敤娆℃暟' })
  usageCount: number;

  @ApiProperty({ description: '鏄惁婵€娲�' })
  isActive: boolean;

  @ApiProperty({ description: 'IP鐧藉悕鍗�' })
  ipWhitelist: string[];

  @ApiProperty({ description: 'User-Agent鐧藉悕鍗�' })
  userAgentWhitelist: string[];

  @ApiProperty({ description: '鍏冩暟鎹�' })
  metadata: Record<string, any>;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: Date;
}

export class ApiKeyListQueryDto {
  @ApiPropertyOptional({ description: '椤电爜', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '姣忛〉鏁伴噺', default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size?: number = 20;

  @ApiPropertyOptional({ description: '鎼滅储鍏抽敭璇�' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: '鏄惁婵€娲�' })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({ description: '鏄惁杩囨湡' })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  expired?: boolean;

  @ApiPropertyOptional({ description: '鎺掑簭瀛楁', enum: ['createdAt', 'updatedAt', 'lastUsedAt', 'name'] })
  @IsOptional()
  @IsString()
  @IsIn(['createdAt', 'updatedAt', 'lastUsedAt', 'name'])
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ description: '鎺掑簭鏂瑰悜', enum: ['ASC', 'DESC'] })
  @IsOptional()
  @IsString()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: string = 'DESC';
}


export class DeveloperCreateDto {
  @ApiProperty({ description: '寮€鍙戣€呭悕绉�' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiProperty({ description: '閭' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: '鍏徃鍚嶇О' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  company?: string;

  @ApiPropertyOptional({ description: '缃戠珯' })
  @IsOptional()
  @IsString()
  @Matches(/^https?:\/\/.+\..+$/, { message: '璇疯緭鍏ユ湁鏁堢殑URL' })
  website?: string;

  @ApiPropertyOptional({ description: '鎻忚堪' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ description: '鍏冩暟鎹�' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class DeveloperUpdateDto {
  @ApiPropertyOptional({ description: '寮€鍙戣€呭悕绉�' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ description: '閭' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: '鍏徃鍚嶇О' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  company?: string;

  @ApiPropertyOptional({ description: '缃戠珯' })
  @IsOptional()
  @IsString()
  @Matches(/^https?:\/\/.+\..+$/, { message: '璇疯緭鍏ユ湁鏁堢殑URL' })
  website?: string;

  @ApiPropertyOptional({ description: '鎻忚堪' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ description: '鏄惁婵€娲�' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: '鍏冩暟鎹�' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class DeveloperResponseDto {
  @ApiProperty({ description: '寮€鍙戣€匢D' })
  id: string;

  @ApiProperty({ description: '鐢ㄦ埛ID' })
  userId: string;

  @ApiProperty({ description: '寮€鍙戣€呭悕绉�' })
  name: string;

  @ApiProperty({ description: '閭' })
  email: string;

  @ApiProperty({ description: '鍏徃鍚嶇О' })
  company: string;

  @ApiProperty({ description: '缃戠珯' })
  website: string;

  @ApiProperty({ description: '鎻忚堪' })
  description: string;

  @ApiProperty({ description: '鏄惁婵€娲�' })
  isActive: boolean;

  @ApiProperty({ description: 'API Key鏁伴噺' })
  apiKeyCount: number;

  @ApiProperty({ description: '鎬昏姹傛暟' })
  totalRequests: number;

  @ApiProperty({ description: '鎴愬姛璇锋眰鏁�' })
  successRequests: number;

  @ApiProperty({ description: '澶辫触璇锋眰鏁�' })
  failedRequests: number;

  @ApiProperty({ description: '鏈€鍚庢椿鍔ㄦ椂闂�' })
  lastActivityAt: Date;

  @ApiProperty({ description: '鍏冩暟鎹�' })
  metadata: Record<string, any>;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: Date;
}


export class ApiStatsQueryDto {
  @ApiProperty({ description: '寮€濮嬫椂闂�' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: '缁撴潫鏃堕棿' })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({ description: '鏃堕棿绮掑害', enum: ['hour', 'day', 'week', 'month'], default: 'day' })
  @IsOptional()
  @IsString()
  @IsIn(['hour', 'day', 'week', 'month'])
  granularity?: string = 'day';

  @ApiPropertyOptional({ description: 'API Key ID' })
  @IsOptional()
  @IsString()
  apiKeyId?: string;

  @ApiPropertyOptional({ description: '鐢ㄦ埛ID' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: '绔偣' })
  @IsOptional()
  @IsString()
  endpoint?: string;

  @ApiPropertyOptional({ description: '鐘舵€佺爜' })
  @IsOptional()
  @IsNumber()
  statusCode?: number;

  @ApiPropertyOptional({ description: '鍒嗙粍瀛楁', enum: ['endpoint', 'method', 'statusCode', 'apiKeyId', 'userId'] })
  @IsOptional()
  @IsString()
  @IsIn(['endpoint', 'method', 'statusCode', 'apiKeyId', 'userId'])
  groupBy?: string;
}

export class ApiStatsResponseDto {
  @ApiProperty({ description: '鏃堕棿鑼冨洿' })
  timeRange: {
    start: string;
    end: string;
    granularity: string;
  };

  @ApiProperty({ description: '鎬昏姹傛暟' })
  totalRequests: number;

  @ApiProperty({ description: '鎴愬姛璇锋眰鏁�' })
  successRequests: number;

  @ApiProperty({ description: '澶辫触璇锋眰鏁�' })
  failedRequests: number;

  @ApiProperty({ description: '骞冲潎鍝嶅簲鏃堕棿锛堟绉掞級' })
  avgResponseTime: number;

  @ApiProperty({ description: '95%鍝嶅簲鏃堕棿锛堟绉掞級' })
  p95ResponseTime: number;

  @ApiProperty({ description: '99%鍝嶅簲鏃堕棿锛堟绉掞級' })
  p99ResponseTime: number;

  @ApiProperty({ description: '鏈€澶у搷搴旀椂闂达紙姣锛�' })
  maxResponseTime: number;

  @ApiProperty({ description: '鏈€娲昏穬鐨勭鐐�' })
  topEndpoints: Array<{
    endpoint: string;
    requestCount: number;
    successRate: number;
    avgResponseTime: number;
  }>;

  @ApiProperty({ description: '鏈€娲昏穬鐨凙PI Key' })
  topApiKeys: Array<{
    apiKeyId: string;
    apiKeyName: string;
    requestCount: number;
    successRate: number;
  }>;

  @ApiProperty({ description: '閿欒鍒嗗竷' })
  errorDistribution: Array<{
    statusCode: number;
    count: number;
    percentage: number;
  }>;

  @ApiProperty({ description: '鏃堕棿搴忓垪鏁版嵁' })
  timeSeries: Array<{
    timestamp: string;
    requestCount: number;
    successCount: number;
    avgResponseTime: number;
  }>;

  @ApiProperty({ description: '鐢熸垚鏃堕棿' })
  generatedAt: string;
}


export class HmacSignatureDto {
  @ApiProperty({ description: 'API Key' })
  @IsString()
  @MinLength(1)
  apiKey: string;

  @ApiProperty({ description: '鏃堕棿鎴筹紙姣锛�' })
  @IsNumber()
  timestamp: number;

  @ApiProperty({ description: '闅忔満鏁�' })
  @IsString()
  @MinLength(8)
  @MaxLength(32)
  nonce: string;

  @ApiProperty({ description: '绛惧悕' })
  @IsString()
  @MinLength(1)
  signature: string;

  @ApiPropertyOptional({ description: '绛惧悕鐗堟湰', default: '1.0' })
  @IsOptional()
  @IsString()
  version?: string = '1.0';
}


export class IdempotencyHeaderDto {
  @ApiProperty({ description: '骞傜瓑鎬ey' })
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  'Idempotency-Key': string;

  @ApiPropertyOptional({ description: '骞傜瓑鎬ey杩囨湡鏃堕棿锛堢锛�', default: 86400 })
  @IsOptional()
  @IsNumber()
  'Idempotency-Key-Expiry'?: number = 86400;
}


export class RateLimitInfoDto {
  @ApiProperty({ description: '褰撳墠璇锋眰鏁�' })
  current: number;

  @ApiProperty({ description: '闄愬埗鏁伴噺' })
  limit: number;

  @ApiProperty({ description: '閲嶇疆鏃堕棿锛堢锛�' })
  resetIn: number;

  @ApiProperty({ description: '绐楀彛澶у皬锛堢锛�' })
  window: number;

  @ApiProperty({ description: '鏄惁瓒呰繃闄愬埗' })
  exceeded: boolean;
}

export class RateLimitResponseDto {
  @ApiProperty({ description: 'API Key閫熺巼闄愬埗' })
  apiKey: RateLimitInfoDto;

  @ApiProperty({ description: 'IP閫熺巼闄愬埗' })
  ip: RateLimitInfoDto;

  @ApiProperty({ description: '绔偣閫熺巼闄愬埗' })
  endpoint: RateLimitInfoDto;

  @ApiProperty({ description: '鐢ㄦ埛閫熺巼闄愬埗' })
  user: RateLimitInfoDto;
}


export class WebhookCreateDto {
  @ApiProperty({ description: 'Webhook鍚嶇О' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiProperty({ description: '鍥炶皟URL' })
  @IsString()
  @Matches(/^https?:\/\/.+\..+$/, { message: '璇疯緭鍏ユ湁鏁堢殑URL' })
  url: string;

  @ApiProperty({ description: '浜嬩欢绫诲瀷', enum: ['api_request', 'api_error', 'rate_limit_exceeded', 'key_created', 'key_revoked'] })
  @IsString()
  @IsIn(['api_request', 'api_error', 'rate_limit_exceeded', 'key_created', 'key_revoked'])
  eventType: string;

  @ApiPropertyOptional({ description: '璇锋眰澶�' })
  @IsOptional()
  @IsObject()
  headers?: Record<string, string>;

  @ApiPropertyOptional({ description: '璇锋眰浣撴ā鏉�' })
  @IsOptional()
  @IsString()
  bodyTemplate?: string;

  @ApiPropertyOptional({ description: '閲嶈瘯娆℃暟', default: 3 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10)
  retryCount?: number = 3;

  @ApiPropertyOptional({ description: '閲嶈瘯闂撮殧锛堢锛�', default: 60 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3600)
  retryInterval?: number = 60;

  @ApiPropertyOptional({ description: '鏄惁鍚敤', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean = true;

  @ApiPropertyOptional({ description: '鍏冩暟鎹�' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class WebhookResponseDto {
  @ApiProperty({ description: 'Webhook ID' })
  id: string;

  @ApiProperty({ description: '鐢ㄦ埛ID' })
  userId: string;

  @ApiProperty({ description: 'Webhook鍚嶇О' })
  name: string;

  @ApiProperty({ description: '鍥炶皟URL' })
  url: string;

  @ApiProperty({ description: '浜嬩欢绫诲瀷' })
  eventType: string;

  @ApiProperty({ description: '璇锋眰澶�' })
  headers: Record<string, string>;

  @ApiProperty({ description: '璇锋眰浣撴ā鏉�' })
  bodyTemplate: string;

  @ApiProperty({ description: '閲嶈瘯娆℃暟' })
  retryCount: number;

  @ApiProperty({ description: '閲嶈瘯闂撮殧锛堢锛�' })
  retryInterval: number;

  @ApiProperty({ description: '鏄惁鍚敤' })
  enabled: boolean;

  @ApiProperty({ description: '鏈€鍚庤Е鍙戞椂闂�' })
  lastTriggeredAt: Date;

  @ApiProperty({ description: '瑙﹀彂娆℃暟' })
  triggerCount: number;

  @ApiProperty({ description: '鎴愬姛娆℃暟' })
  successCount: number;

  @ApiProperty({ description: '澶辫触娆℃暟' })
  failedCount: number;

  @ApiProperty({ description: '鏈€鍚庨敊璇俊鎭�' })
  lastError: string;

  @ApiProperty({ description: '鍏冩暟鎹�' })
  metadata: Record<string, any>;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: Date;
}


export class ApiDocumentationQueryDto {
  @ApiPropertyOptional({ description: 'API鐗堟湰' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ description: '鏍囩' })
  @IsOptional()
  @IsString()
  tag?: string;

  @ApiPropertyOptional({ description: '鎼滅储鍏抽敭璇�' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class ApiEndpointDocumentationDto {
  @ApiProperty({ description: '绔偣璺緞' })
  path: string;

  @ApiProperty({ description: 'HTTP鏂规硶' })
  method: string;

  @ApiProperty({ description: '绔偣鎻忚堪' })
  description: string;

  @ApiProperty({ description: '璇锋眰鍙傛暟' })
  parameters: Array<{
    name: string;
    in: string;
    required: boolean;
    type: string;
    description: string;
  }>;

  @ApiProperty({ description: '璇锋眰浣�' })
  requestBody: {
    required: boolean;
    content: Record<string, any>;
  };

  @ApiProperty({ description: '鍝嶅簲' })
  responses: Record<string, {
    description: string;
    content: Record<string, any>;
  }>;

  @ApiProperty({ description: '瀹夊叏瑕佹眰' })
  security: Array<Record<string, string[]>>;

  @ApiProperty({ description: '鏍囩' })
  tags: string[];

  @ApiProperty({ description: '鏄惁闇€瑕佽璇�' })
  requiresAuth: boolean;

  @ApiProperty({ description: '閫熺巼闄愬埗' })
  rateLimit: {
    limit: number;
    window: number;
  };
}

export class ApiDocumentationResponseDto {
  @ApiProperty({ description: 'API鐗堟湰' })
  version: string;

  @ApiProperty({ description: '鏍囬' })
  title: string;

  @ApiProperty({ description: '鎻忚堪' })
  description: string;

  @ApiProperty({ description: '鏈嶅姟鏉℃' })
  termsOfService: string;

  @ApiProperty({ description: '鑱旂郴浜�' })
  contact: {
    name: string;
    url: string;
    email: string;
  };

  @ApiProperty({ description: '璁稿彲璇�' })
  license: {
    name: string;
    url: string;
  };

  @ApiProperty({ description: '鏈嶅姟鍣�' })
  servers: Array<{
    url: string;
    description: string;
  }>;

  @ApiProperty({ description: '绔偣鍒楄〃' })
  endpoints: ApiEndpointDocumentationDto[];

  @ApiProperty({ description: '瀹夊叏鏂规' })
  securitySchemes: Record<string, {
    type: string;
    description: string;
  }>;

  @ApiProperty({ description: '鏍囩' })
  tags: Array<{
    name: string;
    description: string;
  }>;

  @ApiProperty({ description: '鐢熸垚鏃堕棿' })
  generatedAt: string;
}


export class HealthCheckResponseDto {
  @ApiProperty({ description: '鏈嶅姟鐘舵€�' })
  status: 'healthy' | 'degraded' | 'unhealthy';

  @ApiProperty({ description: '妫€鏌ユ椂闂�' })
  timestamp: string;

  @ApiProperty({ description: '鏈嶅姟鐗堟湰' })
  version: string;

  @ApiProperty({ description: '杩愯鏃堕棿锛堢锛�' })
  uptime: number;

  @ApiProperty({ description: '缁勪欢鍋ュ悍鐘舵€�' })
  components: {
    database: {
      status: 'healthy' | 'degraded' | 'unhealthy';
      latency: number;
      message: string;
    };
    redis: {
      status: 'healthy' | 'degraded' | 'unhealthy';
      latency: number;
      message: string;
    };
    rabbitmq: {
      status: 'healthy' | 'degraded' | 'unhealthy';
      latency: number;
      message: string;
    };
    elasticsearch: {
      status: 'healthy' | 'degraded' | 'unhealthy';
      latency: number;
      message: string;
    };
  };

  @ApiProperty({ description: '鎸囨爣' })
  metrics: {
    memoryUsage: number;
    cpuUsage: number;
    activeConnections: number;
    requestRate: number;
    errorRate: number;
  };
}


export class ApiErrorResponseDto {
  @ApiProperty({ description: '閿欒鐮�' })
  code: string;

  @ApiProperty({ description: '閿欒淇℃伅' })
  message: string;

  @ApiProperty({ description: '閿欒璇︽儏' })
  details?: any;

  @ApiProperty({ description: '璇锋眰ID' })
  requestId: string;

  @ApiProperty({ description: '鏃堕棿鎴�' })
  timestamp: string;

  @ApiProperty({ description: '鏂囨。閾炬帴' })
  documentationUrl: string;
}


export class BatchApiKeyOperationDto {
  @ApiProperty({ description: '鎿嶄綔绫诲瀷', enum: ['activate', 'deactivate', 'delete', 'regenerate'] })
  @IsString()
  @IsIn(['activate', 'deactivate', 'delete', 'regenerate'])
  operation: 'activate' | 'deactivate' | 'delete' | 'regenerate';

  @ApiProperty({ description: 'API Key ID鍒楄〃' })
  @IsArray()
  @IsString({ each: true })
  apiKeyIds: string[];
}

export class BatchOperationResponseDto {
  @ApiProperty({ description: '鎿嶄綔绫诲瀷' })
  operation: string;

  @ApiProperty({ description: '鎴愬姛鏁伴噺' })
  successCount: number;

  @ApiProperty({ description: '澶辫触鏁伴噺' })
  failedCount: number;

  @ApiProperty({ description: '澶辫触璇︽儏' })
  failures: Array<{
    id: string;
    error: string;
  }>;

  @ApiProperty({ description: '鎿嶄綔鏃堕棿' })
  timestamp: string;
}

export { ApiKeyCreateDto as CreateApiKeyDto, ApiKeyUpdateDto as UpdateApiKeyDto };