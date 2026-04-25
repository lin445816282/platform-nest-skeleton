import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsString,
  IsOptional,
  IsObject,
  IsArray,
  IsInt,
  Min,
  Max,
  IsEnum,
  IsNotEmpty,
  ValidateNested,
  IsBoolean,
  IsDateString,
  MinLength,
  MaxLength,
  IsIn,
} from 'class-validator';
import { DynamicQueryDto } from '../../dynamic-crud/dtos/dynamic-query.dto';

export class ExportRequestDto {
  @ApiProperty({ description: '瀵煎嚭浠诲姟鍚嶇О', example: '鐢ㄦ埛鏁版嵁瀵煎嚭' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: '瀹炰綋鍚嶇О', example: 'users' })
  @IsString()
  @IsNotEmpty()
  entity: string;

  @ApiProperty({ description: '瀵煎嚭鏍煎紡', enum: ['excel', 'pdf', 'csv', 'json'], example: 'excel' })
  @IsEnum(['excel', 'pdf', 'csv', 'json'])
  format: 'excel' | 'pdf' | 'csv' | 'json';

  @ApiPropertyOptional({ description: '鏌ヨ鏉′欢', type: DynamicQueryDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => DynamicQueryDto)
  query?: DynamicQueryDto;

  @ApiPropertyOptional({ description: '閫夋嫨瀛楁', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  selectFields?: string[];

  @ApiPropertyOptional({
    description: '鍒楅厤缃�',
    type: [Object],
    example: [
      { field: 'username', title: '鐢ㄦ埛鍚�', width: 100 },
      { field: 'email', title: '閭', width: 150 },
    ],
  })
  @IsOptional()
  @IsArray()
  columnConfig?: Array<{
    field: string;
    title: string;
    width?: number;
    format?: string;
    align?: 'left' | 'center' | 'right';
  }>;

  @ApiPropertyOptional({ description: '浠诲姟浼樺厛绾�', enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' })
  @IsOptional()
  @IsEnum(['low', 'normal', 'high', 'urgent'])
  priority?: 'low' | 'normal' | 'high' | 'urgent' = 'normal';

  @ApiPropertyOptional({ description: '閫氱煡閰嶇疆' })
  @IsOptional()
  @IsObject()
  notificationConfig?: {
    email?: boolean;
    webhook?: string;
    callbackUrl?: string;
  };
}

export class ExportTaskResponseDto {
  @ApiProperty({ description: '浠诲姟ID' })
  id: string;

  @ApiProperty({ description: '浠诲姟鍚嶇О' })
  name: string;

  @ApiProperty({ description: '瀹炰綋鍚嶇О' })
  entity: string;

  @ApiProperty({ description: '瀵煎嚭鏍煎紡' })
  format: string;

  @ApiProperty({ description: '浠诲姟鐘舵€�' })
  status: string;

  @ApiProperty({ description: '杩涘害鐧惧垎姣�' })
  progress: number;

  @ApiPropertyOptional({ description: '鎬昏褰曟暟' })
  totalRecords?: number;

  @ApiPropertyOptional({ description: '宸插鐞嗚褰曟暟' })
  processedRecords?: number;

  @ApiPropertyOptional({ description: '鏂囦欢澶у皬锛堝瓧鑺傦級' })
  fileSize?: number;

  @ApiPropertyOptional({ description: '涓嬭浇URL' })
  downloadUrl?: string;

  @ApiPropertyOptional({ description: '涓嬭浇娆℃暟' })
  downloadCount?: number;

  @ApiPropertyOptional({ description: '閿欒淇℃伅' })
  errorMessage?: string;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: Date;
}

export class MaterializedViewCreateDto {
  @ApiProperty({ description: '瑙嗗浘鍚嶇О', example: 'user_daily_stats' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: '瑙嗗浘鎻忚堪', example: '鐢ㄦ埛姣忔棩缁熻瑙嗗浘' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'SQL鏌ヨ璇彞', example: 'SELECT date, COUNT(*) as user_count FROM users GROUP BY date' })
  @IsString()
  @IsNotEmpty()
  sqlQuery: string;

  @ApiPropertyOptional({ description: '渚濊禆琛�', type: [String], example: ['users', 'orders'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dependentTables?: string[];

  @ApiPropertyOptional({ description: '鍒锋柊绛栫暐', enum: ['manual', 'scheduled', 'on_change', 'realtime'], default: 'scheduled' })
  @IsOptional()
  @IsEnum(['manual', 'scheduled', 'on_change', 'realtime'])
  refreshStrategy?: 'manual' | 'scheduled' | 'on_change' | 'realtime' = 'scheduled';

  @ApiPropertyOptional({ description: '鍒锋柊璁″垝锛圕ron琛ㄨ揪寮忥級', example: '0 0 * * *' })
  @IsOptional()
  @IsString()
  refreshSchedule?: string;

  @ApiPropertyOptional({ description: '缂撳瓨閰嶇疆' })
  @IsOptional()
  @IsObject()
  cacheConfig?: {
    enabled?: boolean;
    ttl?: number;
    maxSize?: number;
  };

  @ApiPropertyOptional({ description: '鏄惁鍚敤', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean = true;
}

export class MaterializedViewUpdateDto {
  @ApiPropertyOptional({ description: '瑙嗗浘鎻忚堪' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'SQL鏌ヨ璇彞' })
  @IsOptional()
  @IsString()
  sqlQuery?: string;

  @ApiPropertyOptional({ description: '渚濊禆琛�', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dependentTables?: string[];

  @ApiPropertyOptional({ description: '鍒锋柊绛栫暐', enum: ['manual', 'scheduled', 'on_change', 'realtime'] })
  @IsOptional()
  @IsEnum(['manual', 'scheduled', 'on_change', 'realtime'])
  refreshStrategy?: 'manual' | 'scheduled' | 'on_change' | 'realtime';

  @ApiPropertyOptional({ description: '鍒锋柊璁″垝锛圕ron琛ㄨ揪寮忥級' })
  @IsOptional()
  @IsString()
  refreshSchedule?: string;

  @ApiPropertyOptional({ description: '缂撳瓨閰嶇疆' })
  @IsOptional()
  @IsObject()
  cacheConfig?: {
    enabled?: boolean;
    ttl?: number;
    maxSize?: number;
  };

  @ApiPropertyOptional({ description: '鏄惁鍚敤' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class MaterializedViewQueryDto {
  @ApiPropertyOptional({ description: '鏌ヨ鍙傛暟', type: Object })
  @IsOptional()
  @IsObject()
  params?: any;

  @ApiPropertyOptional({ description: '鏄惁浣跨敤缂撳瓨', default: true })
  @IsOptional()
  @IsBoolean()
  useCache?: boolean = true;

  @ApiPropertyOptional({ description: '缂撳瓨鏃堕棿锛堢锛�', minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  cacheTtl?: number;

  @ApiPropertyOptional({ description: '鍒嗛〉椤电爜', minimum: 1, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '姣忛〉鏁伴噺', minimum: 1, maximum: 1000, default: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  size?: number = 20;
}

export class DashboardStatsRequestDto {
  @ApiPropertyOptional({ description: '寮€濮嬫椂闂�', example: '2024-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: '缁撴潫鏃堕棿', example: '2024-12-31T23:59:59.999Z' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: '鏃堕棿绮掑害', enum: ['hour', 'day', 'week', 'month', 'year'], default: 'day' })
  @IsOptional()
  @IsEnum(['hour', 'day', 'week', 'month', 'year'])
  granularity?: 'hour' | 'day' | 'week' | 'month' | 'year' = 'day';

  @ApiPropertyOptional({ description: '缁熻缁村害', type: [String], example: ['status', 'category'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dimensions?: string[];

  @ApiPropertyOptional({ description: '鎸囨爣璁＄畻', type: [String], example: ['count', 'sum', 'avg'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  metrics?: string[];

  @ApiPropertyOptional({ description: '杩囨护鏉′欢', type: Object })
  @IsOptional()
  @IsObject()
  filters?: any;
}

export class DashboardStatsResponseDto {
  @ApiProperty({ description: '缁熻缁村害' })
  dimensions: string[];

  @ApiProperty({ description: '鏃堕棿鑼冨洿' })
  timeRange: {
    start: string;
    end: string;
    granularity: string;
  };

  @ApiProperty({ description: '缁熻鏁版嵁', type: [Object] })
  data: Array<{
    timestamp: string;
    dimensions: Record<string, any>;
    metrics: Record<string, any>;
  }>;

  @ApiProperty({ description: '鎬昏' })
  totals: Record<string, any>;

  @ApiPropertyOptional({ description: '鍚屾瘮鏁版嵁' })
  yearOverYear?: Record<string, any>;

  @ApiPropertyOptional({ description: '鐜瘮鏁版嵁' })
  monthOverMonth?: Record<string, any>;

  @ApiProperty({ description: '鐢熸垚鏃堕棿' })
  generatedAt: string;

  @ApiPropertyOptional({ description: '缂撳瓨淇℃伅' })
  cacheInfo?: {
    cached: boolean;
    ttl: number;
    key: string;
  };
}

export class RealTimeMetricsDto {
  @ApiProperty({ description: '鎸囨爣鍚嶇О', example: 'active_users' })
  @IsString()
  @IsNotEmpty()
  metric: string;

  @ApiPropertyOptional({ description: '鏃堕棿绐楀彛锛堢锛�', example: 300 })
  @IsOptional()
  @IsInt()
  @Min(1)
  windowSeconds?: number = 300;

  @ApiPropertyOptional({ description: '鑱氬悎鍑芥暟', enum: ['count', 'sum', 'avg', 'min', 'max'], default: 'count' })
  @IsOptional()
  @IsEnum(['count', 'sum', 'avg', 'min', 'max'])
  aggregation?: 'count' | 'sum' | 'avg' | 'min' | 'max' = 'count';

  @ApiPropertyOptional({ description: '鍒嗙粍瀛楁' })
  @IsOptional()
  @IsString()
  groupBy?: string;
}

export class RealTimeMetricsResponseDto {
  @ApiProperty({ description: '鎸囨爣鍚嶇О' })
  metric: string;

  @ApiProperty({ description: '鏃堕棿绐楀彛锛堢锛�' })
  windowSeconds: number;

  @ApiProperty({ description: '褰撳墠鍊�' })
  currentValue: number;

  @ApiPropertyOptional({ description: '鍘嗗彶瓒嬪娍', type: [Object] })
  history?: Array<{
    timestamp: string;
    value: number;
  }>;

  @ApiPropertyOptional({ description: '鍙樺寲鐜�' })
  changeRate?: number;

  @ApiPropertyOptional({ description: '闃堝€肩姸鎬�' })
  thresholdStatus?: 'normal' | 'warning' | 'critical';

  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: string;
}

export class DashboardWidgetCreateDto {
  @ApiProperty({ description: '缁勪欢鍚嶇О', example: '鐢ㄦ埛澧為暱瓒嬪娍' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: '缁勪欢鎻忚堪' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '缁勪欢绫诲瀷', enum: ['chart', 'table', 'metric', 'gauge', 'map'], example: 'chart' })
  @IsEnum(['chart', 'table', 'metric', 'gauge', 'map'])
  type: 'chart' | 'table' | 'metric' | 'gauge' | 'map';

  @ApiProperty({ description: '鏁版嵁婧愰厤缃�', type: Object })
  @IsObject()
  dataSource: {
    type: 'materialized_view' | 'direct_query' | 'api';
    source: string;
    query?: any;
    refreshInterval?: number;
  };

  @ApiProperty({ description: '鏄剧ず閰嶇疆', type: Object })
  @IsObject()
  displayConfig: {
    title: string;
    width: number;
    height: number;
    position: { x: number; y: number };
    options?: any;
  };

  @ApiPropertyOptional({ description: '鏉冮檺閰嶇疆' })
  @IsOptional()
  @IsObject()
  permissions?: {
    roles?: string[];
    users?: string[];
  };

  @ApiPropertyOptional({ description: '鏄惁鍚敤', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean = true;
}

export class DashboardWidgetResponseDto {
  @ApiProperty({ description: '缁勪欢ID' })
  id: string;

  @ApiProperty({ description: '缁勪欢鍚嶇О' })
  name: string;

  @ApiProperty({ description: '缁勪欢绫诲瀷' })
  type: string;

  @ApiProperty({ description: '鏁版嵁婧愰厤缃�' })
  dataSource: any;

  @ApiProperty({ description: '鏄剧ず閰嶇疆' })
  displayConfig: any;

  @ApiProperty({ description: '鏁版嵁棰勮' })
  dataPreview: any;

  @ApiProperty({ description: '鏈€鍚庡埛鏂版椂闂�' })
  lastRefreshAt: string;

  @ApiProperty({ description: '鏄惁鍚敤' })
  enabled: boolean;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: string;

  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: string;
}

export class DashboardWidgetUpdateDto {
  @ApiPropertyOptional({ description: '缁勪欢鍚嶇О' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ description: '缁勪欢绫诲瀷' })
  @IsOptional()
  @IsString()
  @IsIn(['chart', 'table', 'metric', 'gauge', 'map'])
  type?: string;

  @ApiPropertyOptional({ description: '鏁版嵁婧愰厤缃�' })
  @IsOptional()
  @IsObject()
  dataSource?: any;

  @ApiPropertyOptional({ description: '鏄剧ず閰嶇疆' })
  @IsOptional()
  @IsObject()
  displayConfig?: any;

  @ApiPropertyOptional({ description: '鏄惁鍚敤', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean = true;
}

export { MaterializedViewCreateDto as MaterializedViewResponseDto };