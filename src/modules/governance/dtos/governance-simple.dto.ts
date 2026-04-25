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

  @ApiPropertyOptional({ description: '妫€鏌ラ棿闅旓紙姣锛�' })
  @IsOptional()
  @IsNumber()
  checkInterval?: number;
}

export class ConfigurationCreateDto {
  @ApiProperty({ description: '閰嶇疆閿�' })
  @IsString()
  key: string;

  @ApiProperty({ description: '閰嶇疆鍊�' })
  @IsString()
  value: string;

  @ApiPropertyOptional({ description: '鐜' })
  @IsOptional()
  @IsString()
  environment?: string;

  @ApiPropertyOptional({ description: '鍛藉悕绌洪棿' })
  @IsOptional()
  @IsString()
  namespace?: string;
}

export class ErrorCodeCreateDto {
  @ApiProperty({ description: '閿欒鐮�' })
  @IsString()
  code: string;

  @ApiProperty({ description: '閿欒娑堟伅' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ description: 'HTTP鐘舵€佺爜' })
  @IsOptional()
  @IsNumber()
  httpStatus?: number;

  @ApiPropertyOptional({ description: '涓ラ噸绋嬪害' })
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'critical'])
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

export class ApiVersionCreateDto {
  @ApiProperty({ description: '鐗堟湰鍙�' })
  @IsString()
  version: string;

  @ApiProperty({ description: '鐗堟湰鍚嶇О' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: '鎻忚堪' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '鐘舵€�' })
  @IsOptional()
  @IsEnum(['draft', 'beta', 'stable', 'deprecated', 'retired'])
  status?: 'draft' | 'beta' | 'stable' | 'deprecated' | 'retired';
}

export class AuditTrailQueryDto {
  @ApiPropertyOptional({ description: '椤电爜' })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ description: '姣忛〉澶у皬' })
  @IsOptional()
  @IsNumber()
  size?: number = 20;

  @ApiPropertyOptional({ description: '瀹炰綋绫诲瀷' })
  @IsOptional()
  @IsString()
  entityType?: string;

  @ApiPropertyOptional({ description: '鎿嶄綔绫诲瀷' })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiPropertyOptional({ description: '鐢ㄦ埛ID' })
  @IsOptional()
  @IsString()
  userId?: string;
}