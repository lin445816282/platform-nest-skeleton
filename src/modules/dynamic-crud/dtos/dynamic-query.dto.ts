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
  IsBoolean,
  ValidateNested,
  IsEnum,
  IsNotEmpty,
} from 'class-validator';

export class FilterConditionDto {
  @ApiPropertyOptional({ description: '绛変簬' })
  @IsOptional()
  $eq?: any;

  @ApiPropertyOptional({ description: '涓嶇瓑浜�' })
  @IsOptional()
  $ne?: any;

  @ApiPropertyOptional({ description: '澶т簬' })
  @IsOptional()
  $gt?: any;

  @ApiPropertyOptional({ description: '澶т簬绛変簬' })
  @IsOptional()
  $gte?: any;

  @ApiPropertyOptional({ description: '灏忎簬' })
  @IsOptional()
  $lt?: any;

  @ApiPropertyOptional({ description: '灏忎簬绛変簬' })
  @IsOptional()
  $lte?: any;

  @ApiPropertyOptional({ description: '妯＄硦鍖归厤锛屼娇鐢�%浣滀负閫氶厤绗�' })
  @IsOptional()
  @IsString()
  $like?: string;

  @ApiPropertyOptional({ description: '涓嶅尯鍒嗗ぇ灏忓啓鐨勬ā绯婂尮閰�' })
  @IsOptional()
  @IsString()
  $ilike?: string;

  @ApiPropertyOptional({ description: '鍦ㄦ暟缁勪腑', type: [Object] })
  @IsOptional()
  @IsArray()
  $in?: any[];

  @ApiPropertyOptional({ description: '涓嶅湪鏁扮粍涓�', type: [Object] })
  @IsOptional()
  @IsArray()
  $notIn?: any[];

  @ApiPropertyOptional({ description: '鍦ㄥ尯闂村唴', type: [Object], minItems: 2, maxItems: 2 })
  @IsOptional()
  @IsArray()
  $between?: [any, any];

  @ApiPropertyOptional({ description: '鏄惁涓篘ULL' })
  @IsOptional()
  @IsBoolean()
  $isNull?: boolean;

  @ApiPropertyOptional({ description: '鏄惁涓嶄负NULL' })
  @IsOptional()
  @IsBoolean()
  $notNull?: boolean;

  @ApiPropertyOptional({ description: 'JSON瀛楁鍖呭惈' })
  @IsOptional()
  $jsonContains?: any;

  @ApiPropertyOptional({
    description: 'JSON璺緞鏌ヨ',
    type: () => Object,
    example: { path: '$.status', value: 'active' },
  })
  @IsOptional()
  @IsObject()
  $jsonPath?: { path: string; value: any };
}

export class FilterGroupDto {
  @ApiProperty({ description: '閫昏緫杩愮畻绗�', enum: ['AND', 'OR'] })
  @IsEnum(['AND', 'OR'])
  operator: 'AND' | 'OR';

  @ApiProperty({ description: '鏉′欢鍒楄〃', type: [Object] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object)
  conditions: (FilterConditionDto | FilterGroupDto)[];
}

export class SortDto {
  @ApiProperty({ description: '鎺掑簭瀛楁' })
  @IsString()
  @IsNotEmpty()
  field: string;

  @ApiPropertyOptional({ description: '鎺掑簭鏂瑰悜', enum: ['ASC', 'DESC'], default: 'ASC' })
  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  order?: 'ASC' | 'DESC' = 'ASC';

  @ApiPropertyOptional({ description: 'NULL鍊兼帓搴忎綅缃�', enum: ['FIRST', 'LAST'] })
  @IsOptional()
  @IsEnum(['FIRST', 'LAST'])
  nulls?: 'FIRST' | 'LAST';
}

export class PaginationDto {
  @ApiPropertyOptional({ description: '椤电爜锛屼粠1寮€濮�', minimum: 1, default: 1 })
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

  @ApiPropertyOptional({ description: '娓告爣鍒嗛〉鐨勬父鏍囧€�' })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({ description: '娓告爣鍒嗛〉鏂瑰悜', enum: ['forward', 'backward'], default: 'forward' })
  @IsOptional()
  @IsEnum(['forward', 'backward'])
  direction?: 'forward' | 'backward' = 'forward';
}

export class RelationDto {
  @ApiPropertyOptional({ description: '閫夋嫨瀛楁', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  select?: string[];

  @ApiPropertyOptional({ description: '鍏宠仈杩囨护鏉′欢', type: Object })
  @IsOptional()
  @IsObject()
  where?: Record<string, any>;

  @ApiPropertyOptional({ description: '鍏宠仈鎺掑簭', type: [SortDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SortDto)
  order?: SortDto[];
}

export class LockDto {
  @ApiPropertyOptional({
    description: '閿佹ā寮�',
    enum: [
      'pessimistic_read',
      'pessimistic_write',
      'dirty_read',
      'for_update',
      'for_no_key_update',
      'for_share',
      'for_key_share',
    ],
    default: 'for_update',
  })
  @IsOptional()
  @IsString()
  mode?: string = 'for_update';

  @ApiPropertyOptional({ description: '閿佸畾鐨勮〃', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tables?: string[];
}

export class CacheDto {
  @ApiPropertyOptional({ description: '鏄惁鍚敤缂撳瓨', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean = true;

  @ApiPropertyOptional({ description: '缂撳瓨鏃堕棿锛堢锛�', minimum: 1, default: 300 })
  @IsOptional()
  @IsInt()
  @Min(1)
  ttl?: number = 300;

  @ApiPropertyOptional({ description: '鑷畾涔夌紦瀛橀敭' })
  @IsOptional()
  @IsString()
  key?: string;
}

export class DynamicQueryDto {
  @ApiPropertyOptional({
    description: '鍔ㄦ€佽繃婊ゆ潯浠�',
    type: Object,
    example: {
      status: { $eq: 'active' },
      created_at: { $gte: '2024-01-01', $lte: '2024-12-31' },
    },
  })
  @IsOptional()
  @IsObject()
  filters?: Record<string, FilterConditionDto | FilterGroupDto[]>;

  @ApiPropertyOptional({ description: '鍒嗛〉閰嶇疆', type: PaginationDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PaginationDto)
  pagination?: PaginationDto;

  @ApiPropertyOptional({ description: '鎺掑簭瑙勫垯', type: [SortDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SortDto)
  sort?: SortDto[];

  @ApiPropertyOptional({ description: '閫夋嫨瀛楁', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  select?: string[];

  @ApiPropertyOptional({
    description: '鍏宠仈鍏崇郴鍔犺浇',
    type: Object,
    example: {
      orders: {
        select: ['id', 'amount'],
        where: { status: { $eq: 'completed' } },
      },
    },
  })
  @IsOptional()
  @IsObject()
  relations?: Record<string, boolean | RelationDto>;

  @ApiPropertyOptional({ description: '鍒嗙粍瀛楁', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  groupBy?: string[];

  @ApiPropertyOptional({ description: '鍒嗙粍鍚庤繃婊ゆ潯浠�', type: Object })
  @IsOptional()
  @IsObject()
  having?: Record<string, any>;

  @ApiPropertyOptional({ description: '鏄惁鍘婚噸', default: false })
  @IsOptional()
  @IsBoolean()
  distinct?: boolean = false;

  @ApiPropertyOptional({ description: '鏄惁鍖呭惈杞垹闄ゆ暟鎹�', default: false })
  @IsOptional()
  @IsBoolean()
  withDeleted?: boolean = false;

  @ApiPropertyOptional({ description: '閿侀厤缃�', type: LockDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => LockDto)
  lock?: LockDto;

  @ApiPropertyOptional({ description: '缂撳瓨閰嶇疆', type: CacheDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CacheDto)
  cache?: CacheDto;
}

export class PaginatedResponseDto<T> {
  @ApiProperty({ description: '鏁版嵁鍒楄〃', type: [Object] })
  items: T[];

  @ApiProperty({ description: '鎬昏褰曟暟' })
  total: number;

  @ApiProperty({ description: '褰撳墠椤电爜' })
  page: number;

  @ApiProperty({ description: '姣忛〉鏁伴噺' })
  size: number;

  @ApiProperty({ description: '鎬婚〉鏁�' })
  totalPages: number;

  @ApiPropertyOptional({ description: '鏄惁鏈変笂涓€椤�' })
  hasPrevious: boolean;

  @ApiPropertyOptional({ description: '鏄惁鏈変笅涓€椤�' })
  hasNext: boolean;

  @ApiPropertyOptional({ description: '娓告爣鍒嗛〉鐨勪笅涓€椤垫父鏍�' })
  nextCursor?: string;

  @ApiPropertyOptional({ description: '娓告爣鍒嗛〉鐨勪笂涓€椤垫父鏍�' })
  previousCursor?: string;
}

export class CursorPaginationDto {
  @ApiPropertyOptional({ description: '娓告爣鍊�' })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({ description: '姣忛〉鏁伴噺', minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ description: '鍒嗛〉鏂瑰悜', enum: ['forward', 'backward'], default: 'forward' })
  @IsOptional()
  @IsEnum(['forward', 'backward'])
  direction?: 'forward' | 'backward' = 'forward';
}

export class CursorPaginatedResponseDto<T> {
  @ApiProperty({ description: '鏁版嵁鍒楄〃', type: [Object] })
  items: T[];

  @ApiPropertyOptional({ description: '涓嬩竴椤垫父鏍�' })
  nextCursor?: string;

  @ApiPropertyOptional({ description: '涓婁竴椤垫父鏍�' })
  previousCursor?: string;

  @ApiProperty({ description: '鏄惁鏈夋洿澶氭暟鎹�' })
  hasMore: boolean;
}