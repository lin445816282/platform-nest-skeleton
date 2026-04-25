import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsNumber, IsOptional, IsArray, IsObject, IsEnum, IsDateString } from 'class-validator';

export class FeatureFlagCreateDto {
  @ApiProperty({ description: '鐗规€у紑鍏冲悕绉�' })
  @IsString()
  name: string;

  @ApiProperty({ description: '鏄惁鍚敤' })
  @IsBoolean()
  isEnabled: boolean;

  @ApiPropertyOptional({ description: '鎻忚堪' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class FeatureFlagUpdateDto {
  @ApiPropertyOptional({ description: '鐗规€у紑鍏冲悕绉�' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '鏄惁鍚敤' })
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @ApiPropertyOptional({ description: '鎻忚堪' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class HealthCheckCreateDto {
  @ApiProperty({ description: '鍋ュ悍妫€鏌ュ悕绉�' })
  @IsString()
  name: string;

  @ApiProperty({ description: '妫€鏌ョ被鍨�' })
  @IsEnum(['http', 'tcp', 'ping', 'custom'])
  type: 'http' | 'tcp' | 'ping' | 'custom';

  @ApiProperty({ description: '妫€鏌ョ洰鏍�' })
  @IsString()
  target: string;
}

export class ConfigurationCreateDto {
  @ApiProperty({ description: 'Configuration key' })
  @IsString()
  key: string;

  @ApiProperty({ description: 'Configuration value' })
  @IsString()
  value: string;

  @ApiPropertyOptional({ description: 'Environment' })
  @IsOptional()
  @IsString()
  environment?: string;

  @ApiPropertyOptional({ description: 'Namespace' })
  @IsOptional()
  @IsString()
  namespace?: string;

  @ApiPropertyOptional({ description: 'Dependencies' })
  @IsOptional()
  @IsArray()
  dependencies?: Array<{
    configurationKey: string;
    requiredValue?: any;
    condition: 'equals' | 'notEquals' | 'exists' | 'notExists';
  }>;

  @ApiPropertyOptional({ description: 'Description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Value type' })
  @IsOptional()
  @IsString()
  valueType?: 'string' | 'number' | 'boolean' | 'json' | 'array' | 'object';

  @ApiPropertyOptional({ description: 'Is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Is encrypted' })
  @IsOptional()
  @IsBoolean()
  isEncrypted?: boolean;

  @ApiPropertyOptional({ description: 'Is sensitive' })
  @IsOptional()
  @IsBoolean()
  isSensitive?: boolean;
}

export class ErrorCodeCreateDto {
  @ApiProperty({ description: '閿欒鐮�' })
  @IsString()
  code: string;

  @ApiProperty({ description: '閿欒娑堟伅' })
  @IsString()
  message: string;
}

export class ApiVersionCreateDto {
  @ApiProperty({ description: '鐗堟湰鍙�' })
  @IsString()
  version: string;

  @ApiProperty({ description: '鐗堟湰鍚嶇О' })
  @IsString()
  name: string;
}

export class BaseQueryDto {
  @ApiPropertyOptional({ description: '椤电爜', default: 1 })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ description: '姣忛〉澶у皬', default: 20 })
  @IsOptional()
  @IsNumber()
  size?: number = 20;

  @ApiPropertyOptional({ description: '鎼滅储鍏抽敭璇�' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class FeatureFlagResponseDto {
  @ApiProperty({ description: 'ID' })
  id: string;

  @ApiProperty({ description: '鐗规€у紑鍏冲悕绉�' })
  name: string;

  @ApiProperty({ description: '鏄惁鍚敤' })
  isEnabled: boolean;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: Date;
}

export class HealthCheckResponseDto {
  @ApiProperty({ description: 'ID' })
  id: string;

  @ApiProperty({ description: '鍋ュ悍妫€鏌ュ悕绉�' })
  name: string;

  @ApiProperty({ description: '妫€鏌ョ被鍨�' })
  type: string;

  @ApiProperty({ description: '妫€鏌ョ洰鏍�' })
  target: string;

  @ApiProperty({ description: '鐘舵€�' })
  status: string;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;
}

export class ConfigurationResponseDto {
  @ApiProperty({ description: 'ID' })
  id: string;

  @ApiProperty({ description: 'Configuration key' })
  key: string;

  @ApiProperty({ description: 'Configuration value' })
  value: string;

  @ApiProperty({ description: 'Description' })
  description: string;

  @ApiProperty({ description: 'Value type' })
  valueType: string;

  @ApiProperty({ description: 'Environment' })
  environment: string;

  @ApiProperty({ description: 'Namespace' })
  namespace: string;

  @ApiProperty({ description: 'Is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Is encrypted' })
  isEncrypted: boolean;

  @ApiProperty({ description: 'Is sensitive' })
  isSensitive: boolean;

  @ApiProperty({ description: 'Metadata' })
  metadata: any;

  @ApiProperty({ description: 'Dependencies' })
  dependencies: any;

  @ApiProperty({ description: 'Change history' })
  changeHistory: any;

  @ApiProperty({ description: 'Effective from' })
  effectiveFrom: Date;

  @ApiProperty({ description: 'Effective until' })
  effectiveUntil: Date;

  @ApiProperty({ description: 'Rollout strategy' })
  rolloutStrategy: string;

  @ApiProperty({ description: 'Rollout config' })
  rolloutConfig: any;

  @ApiProperty({ description: 'Notifications' })
  notifications: any;

  @ApiProperty({ description: 'Usage count' })
  usageCount: number;

  @ApiProperty({ description: 'Last used at' })
  lastUsedAt: Date;

  @ApiProperty({ description: 'Usage stats' })
  usageStats: any;

  @ApiProperty({ description: 'Impact level' })
  impactLevel: string;

  @ApiProperty({ description: 'Requires restart' })
  requiresRestart: boolean;

  @ApiProperty({ description: 'Requires revalidation' })
  requiresRevalidation: boolean;

  @ApiProperty({ description: 'Created at' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: Date;

  @ApiProperty({ description: 'Created by' })
  createdBy: string;

  @ApiProperty({ description: 'Updated by' })
  updatedBy: string;
}

export class ErrorCodeResponseDto {
  @ApiProperty({ description: 'ID' })
  id: string;

  @ApiProperty({ description: '閿欒鐮�' })
  code: string;

  @ApiProperty({ description: '閿欒娑堟伅' })
  message: string;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;
}

export class ApiVersionResponseDto {
  @ApiProperty({ description: 'ID' })
  id: string;

  @ApiProperty({ description: '鐗堟湰鍙�' })
  version: string;

  @ApiProperty({ description: '鐗堟湰鍚嶇О' })
  name: string;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;
}

export { FeatureFlagCreateDto as FeatureFlagCheckDto, FeatureFlagResponseDto as FeatureFlagCheckResponseDto };
export { ConfigurationCreateDto as ConfigurationGetDto, ConfigurationResponseDto as ConfigurationGetResponseDto };
export { HealthCheckCreateDto as HealthCheckRunDto, HealthCheckResponseDto as HealthCheckRunResponseDto };
export { HealthCheckCreateDto as HealthCheckSilenceDto };
export { HealthCheckCreateDto as AuditTrailCreateDto, HealthCheckResponseDto as AuditTrailResponseDto };