import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('materialized_views')
@Index('idx_materialized_views_name', ['name'], { unique: true })
@Index('idx_materialized_views_refresh_status', ['refreshStatus'])
@Index('idx_materialized_views_last_refresh_at', ['lastRefreshAt'])
@Index('idx_materialized_views_next_refresh_at', ['nextRefreshAt'])
export class MaterializedView {
  @ApiProperty({ description: '瑙嗗浘ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: '瑙嗗浘鍚嶇О', example: 'user_daily_stats' })
  @Column({ length: 100, unique: true })
  name: string;

  @ApiProperty({ description: '瑙嗗浘鎻忚堪', example: '鐢ㄦ埛姣忔棩缁熻瑙嗗浘' })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ description: 'SQL鏌ヨ璇彞', type: 'text' })
  @Column({ name: 'sql_query', type: 'text' })
  sqlQuery: string;

  @ApiProperty({ description: '渚濊禆琛�', type: 'jsonb' })
  @Column({ name: 'dependent_tables', type: 'jsonb' })
  dependentTables: string[];

  @ApiProperty({ description: '鍒锋柊绛栫暐', enum: ['manual', 'scheduled', 'on_change', 'realtime'], example: 'scheduled' })
  @Column({
    name: 'refresh_strategy',
    type: 'enum',
    enum: ['manual', 'scheduled', 'on_change', 'realtime'],
    default: 'scheduled',
  })
  refreshStrategy: 'manual' | 'scheduled' | 'on_change' | 'realtime';

  @ApiProperty({ description: '鍒锋柊璁″垝锛圕ron琛ㄨ揪寮忥級', example: '0 0 * * *', nullable: true })
  @Column({ name: 'refresh_schedule', length: 50, nullable: true })
  refreshSchedule: string;

  @ApiProperty({ description: '鍒锋柊鐘舵€�', enum: ['idle', 'refreshing', 'failed', 'disabled'], example: 'idle' })
  @Column({
    name: 'refresh_status',
    type: 'enum',
    enum: ['idle', 'refreshing', 'failed', 'disabled'],
    default: 'idle',
  })
  refreshStatus: 'idle' | 'refreshing' | 'failed' | 'disabled';

  @ApiProperty({ description: '鏈€鍚庡埛鏂版椂闂�', nullable: true })
  @Column({ name: 'last_refresh_at', type: 'timestamptz', nullable: true })
  lastRefreshAt: Date;

  @ApiProperty({ description: '涓嬫鍒锋柊鏃堕棿', nullable: true })
  @Column({ name: 'next_refresh_at', type: 'timestamptz', nullable: true })
  nextRefreshAt: Date;

  @ApiProperty({ description: '鍒锋柊鎸佺画鏃堕棿锛堟绉掞級', example: 1500, nullable: true })
  @Column({ name: 'refresh_duration_ms', type: 'integer', nullable: true })
  refreshDurationMs: number;

  @ApiProperty({ description: '鍒锋柊閿欒淇℃伅', type: 'text', nullable: true })
  @Column({ name: 'refresh_error', type: 'text', nullable: true })
  refreshError: string;

  @ApiProperty({ description: '鍒锋柊閲嶈瘯娆℃暟', example: 0 })
  @Column({ name: 'refresh_retry_count', default: 0 })
  refreshRetryCount: number;

  @ApiProperty({ description: '鏈€澶ч噸璇曟鏁�', example: 3 })
  @Column({ name: 'max_refresh_retries', default: 3 })
  maxRefreshRetries: number;

  @ApiProperty({ description: '鏁版嵁琛屾暟', example: 1000, nullable: true })
  @Column({ name: 'row_count', type: 'bigint', nullable: true })
  rowCount: number;

  @ApiProperty({ description: '鏁版嵁澶у皬锛堝瓧鑺傦級', example: 102400, nullable: true })
  @Column({ name: 'data_size_bytes', type: 'bigint', nullable: true })
  dataSizeBytes: number;

  @ApiProperty({ description: '绱㈠紩澶у皬锛堝瓧鑺傦級', example: 51200, nullable: true })
  @Column({ name: 'index_size_bytes', type: 'bigint', nullable: true })
  indexSizeBytes: number;

  @ApiProperty({ description: '缂撳瓨閰嶇疆', type: 'jsonb', nullable: true })
  @Column({ name: 'cache_config', type: 'jsonb', nullable: true })
  cacheConfig: {
    enabled: boolean;
    ttl: number;
    maxSize: number;
  };

  @ApiProperty({ description: '鎬ц兘鎸囨爣', type: 'jsonb', nullable: true })
  @Column({ name: 'performance_metrics', type: 'jsonb', nullable: true })
  performanceMetrics: {
    avgQueryTimeMs: number;
    queryCount: number;
    cacheHitRate: number;
    lastQueryAt: Date;
  };

  @ApiProperty({ description: '鏄惁鍚敤', example: true })
  @Column({ default: true })
  enabled: boolean;

  @ApiProperty({ description: '鐗堟湰鍙�', example: 1 })
  @Column({ default: 1 })
  version: number;

  @ApiProperty({ description: '鍏冩暟鎹�', type: 'jsonb', nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

  @ApiProperty({ description: '鍒涘缓鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  setDefaultCacheConfig() {
    if (!this.cacheConfig) {
      this.cacheConfig = {
        enabled: true,
        ttl: 300,
        maxSize: 100, // 100MB
      };
    }

    if (!this.performanceMetrics) {
      this.performanceMetrics = {
        avgQueryTimeMs: 0,
        queryCount: 0,
        cacheHitRate: 0,
        lastQueryAt: null,
      };
    }

    this.calculateNextRefreshTime();
  }

  @BeforeUpdate()
  updateNextRefreshTime() {
    if (this.refreshStrategy === 'scheduled' && this.refreshSchedule) {
      this.calculateNextRefreshTime();
    }
  }

  private calculateNextRefreshTime(): void {
    if (this.refreshStrategy === 'scheduled' && this.refreshSchedule) {
      const nextRefresh = new Date();
      nextRefresh.setHours(nextRefresh.getHours() + 1);
      this.nextRefreshAt = nextRefresh;
    } else {
      this.nextRefreshAt = null;
    }
  }

  startRefresh(): void {
    this.refreshStatus = 'refreshing';
    this.refreshError = null;
    this.refreshRetryCount = 0;
  }

  completeRefresh(durationMs: number, rowCount: number, dataSizeBytes: number): void {
    this.refreshStatus = 'idle';
    this.lastRefreshAt = new Date();
    this.refreshDurationMs = durationMs;
    this.rowCount = rowCount;
    this.dataSizeBytes = dataSizeBytes;
    this.refreshError = null;
    this.refreshRetryCount = 0;
    this.calculateNextRefreshTime();
    this.version++;
  }

  failRefresh(error: Error): void {
    this.refreshStatus = 'failed';
    this.refreshError = error.message;
    this.refreshRetryCount++;
    
    if (this.refreshRetryCount >= this.maxRefreshRetries) {
      this.enabled = false;
    }
  }

  recordQuery(queryTimeMs: number): void {
    const metrics = this.performanceMetrics;
    const totalQueryTime = metrics.avgQueryTimeMs * metrics.queryCount;
    
    metrics.queryCount++;
    metrics.avgQueryTimeMs = (totalQueryTime + queryTimeMs) / metrics.queryCount;
    metrics.lastQueryAt = new Date();
    
    if (this.cacheConfig.enabled) {
      metrics.cacheHitRate = metrics.cacheHitRate * 0.9 + 0.1;
    }
  }

  needsRefresh(): boolean {
    if (!this.enabled || this.refreshStatus === 'refreshing') {
      return false;
    }

    switch (this.refreshStrategy) {
      case 'manual':
        return false;
      case 'scheduled':
        return this.nextRefreshAt && new Date() >= this.nextRefreshAt;
      case 'on_change':
        return false;
      case 'realtime':
        return true;
      default:
        return false;
    }
  }

  getCacheKey(queryParams?: any): string {
    const baseKey = `materialized_view:${this.name}:v${this.version}`;
    
    if (!queryParams) {
      return baseKey;
    }

    const paramsHash = require('crypto')
      .createHash('md5')
      .update(JSON.stringify(queryParams))
      .digest('hex')
      .substring(0, 8);

    return `${baseKey}:${paramsHash}`;
  }

  toResponseDto(): any {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      refreshStrategy: this.refreshStrategy,
      refreshSchedule: this.refreshSchedule,
      refreshStatus: this.refreshStatus,
      lastRefreshAt: this.lastRefreshAt,
      nextRefreshAt: this.nextRefreshAt,
      refreshDurationMs: this.refreshDurationMs,
      refreshError: this.refreshError,
      refreshRetryCount: this.refreshRetryCount,
      maxRefreshRetries: this.maxRefreshRetries,
      rowCount: this.rowCount,
      dataSizeBytes: this.dataSizeBytes,
      indexSizeBytes: this.indexSizeBytes,
      cacheConfig: this.cacheConfig,
      performanceMetrics: this.performanceMetrics,
      enabled: this.enabled,
      version: this.version,
      needsRefresh: this.needsRefresh(),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  getStats(): any {
    return {
      id: this.id,
      name: this.name,
      rowCount: this.rowCount,
      dataSizeBytes: this.dataSizeBytes,
      indexSizeBytes: this.indexSizeBytes,
      totalSizeBytes: (this.dataSizeBytes || 0) + (this.indexSizeBytes || 0),
      lastRefreshAt: this.lastRefreshAt,
      refreshDurationMs: this.refreshDurationMs,
      queryCount: this.performanceMetrics?.queryCount || 0,
      avgQueryTimeMs: this.performanceMetrics?.avgQueryTimeMs || 0,
      cacheHitRate: this.performanceMetrics?.cacheHitRate || 0,
      enabled: this.enabled,
      version: this.version,
    };
  }
}