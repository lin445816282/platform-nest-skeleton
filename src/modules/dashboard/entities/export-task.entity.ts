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
import { Exclude } from 'class-transformer';

@Entity('export_tasks')
@Index('idx_export_tasks_user_id', ['userId'])
@Index('idx_export_tasks_status', ['status'])
@Index('idx_export_tasks_created_at', ['createdAt'])
@Index('idx_export_tasks_expires_at', ['expiresAt'])
export class ExportTask {
  @ApiProperty({ description: '浠诲姟ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: '鐢ㄦ埛ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ApiProperty({ description: '浠诲姟鍚嶇О', example: '鐢ㄦ埛鏁版嵁瀵煎嚭' })
  @Column({ length: 200 })
  name: string;

  @ApiProperty({ description: '瀹炰綋鍚嶇О', example: 'users' })
  @Column({ length: 100 })
  entity: string;

  @ApiProperty({ description: '瀵煎嚭鏍煎紡', enum: ['excel', 'pdf', 'csv', 'json'], example: 'excel' })
  @Column({
    type: 'enum',
    enum: ['excel', 'pdf', 'csv', 'json'],
    default: 'excel',
  })
  format: 'excel' | 'pdf' | 'csv' | 'json';

  @ApiProperty({ description: '鏌ヨ鏉′欢', type: 'jsonb' })
  @Column({ name: 'query_params', type: 'jsonb' })
  queryParams: any;

  @ApiProperty({ description: '閫夋嫨瀛楁', type: 'jsonb', nullable: true })
  @Column({ name: 'select_fields', type: 'jsonb', nullable: true })
  selectFields: string[];

  @ApiProperty({ description: '瀵煎嚭鍒楅厤缃�', type: 'jsonb', nullable: true })
  @Column({ name: 'column_config', type: 'jsonb', nullable: true })
  columnConfig: Array<{
    field: string;
    title: string;
    width?: number;
    format?: string;
    align?: 'left' | 'center' | 'right';
  }>;

  @ApiProperty({ description: '浠诲姟鐘舵€�', enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'], example: 'pending' })
  @Column({
    type: 'enum',
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'pending',
  })
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

  @ApiProperty({ description: '杩涘害鐧惧垎姣�', example: 0, minimum: 0, maximum: 100 })
  @Column({ type: 'integer', default: 0 })
  progress: number;

  @ApiProperty({ description: '鎬昏褰曟暟', example: 1000, nullable: true })
  @Column({ name: 'total_records', type: 'integer', nullable: true })
  totalRecords: number;

  @ApiProperty({ description: '宸插鐞嗚褰曟暟', example: 0, nullable: true })
  @Column({ name: 'processed_records', type: 'integer', default: 0 })
  processedRecords: number;

  @ApiProperty({ description: '鏂囦欢澶у皬锛堝瓧鑺傦級', example: 102400, nullable: true })
  @Column({ name: 'file_size', type: 'bigint', nullable: true })
  fileSize: number;

  @ApiProperty({ description: '鏂囦欢璺緞', example: '/exports/users_20240101.xlsx', nullable: true })
  @Column({ name: 'file_path', type: 'text', nullable: true })
  filePath: string;

  @ApiProperty({ description: '涓嬭浇URL', example: 'https://cdn.example.com/exports/users_20240101.xlsx', nullable: true })
  @Column({ name: 'download_url', type: 'text', nullable: true })
  downloadUrl: string;

  @ApiProperty({ description: '涓嬭浇娆℃暟', example: 0 })
  @Column({ name: 'download_count', default: 0 })
  downloadCount: number;

  @ApiProperty({ description: '鏈€鍚庝笅杞芥椂闂�', nullable: true })
  @Column({ name: 'last_download_at', type: 'timestamptz', nullable: true })
  lastDownloadAt: Date;

  @ApiProperty({ description: '閿欒淇℃伅', type: 'text', nullable: true })
  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  @ApiProperty({ description: '閿欒鍫嗘爤', type: 'text', nullable: true })
  @Exclude()
  @Column({ name: 'error_stack', type: 'text', nullable: true })
  errorStack: string;

  @ApiProperty({ description: '閲嶈瘯娆℃暟', example: 0 })
  @Column({ name: 'retry_count', default: 0 })
  retryCount: number;

  @ApiProperty({ description: '鏈€澶ч噸璇曟鏁�', example: 3 })
  @Column({ name: 'max_retries', default: 3 })
  maxRetries: number;

  @ApiProperty({ description: '涓嬫閲嶈瘯鏃堕棿', nullable: true })
  @Column({ name: 'next_retry_at', type: 'timestamptz', nullable: true })
  nextRetryAt: Date;

  @ApiProperty({ description: '浠诲姟浼樺厛绾�', enum: ['low', 'normal', 'high', 'urgent'], example: 'normal' })
  @Column({
    type: 'enum',
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal',
  })
  priority: 'low' | 'normal' | 'high' | 'urgent';

  @ApiProperty({ description: '浠诲姟瓒呮椂鏃堕棿锛堢锛�', example: 3600 })
  @Column({ name: 'timeout_seconds', default: 3600 })
  timeoutSeconds: number;

  @ApiProperty({ description: '浠诲姟寮€濮嬫椂闂�', nullable: true })
  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date;

  @ApiProperty({ description: '浠诲姟瀹屾垚鏃堕棿', nullable: true })
  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date;

  @ApiProperty({ description: '浠诲姟杩囨湡鏃堕棿', nullable: true })
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date;

  @ApiProperty({ description: '閫氱煡閰嶇疆', type: 'jsonb', nullable: true })
  @Column({ name: 'notification_config', type: 'jsonb', nullable: true })
  notificationConfig: {
    email?: boolean;
    webhook?: string;
    callbackUrl?: string;
  };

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
  setDefaultExpiresAt() {
    if (!this.expiresAt) {
      const expires = new Date();
      expires.setDate(expires.getDate() + 7);
      this.expiresAt = expires;
    }
  }

  @BeforeUpdate()
  updateProgress() {
    if (this.totalRecords && this.totalRecords > 0) {
      this.progress = Math.min(100, Math.round((this.processedRecords / this.totalRecords) * 100));
    }
  }

  isExpired(): boolean {
    if (!this.expiresAt) return false;
    return new Date() > this.expiresAt;
  }

  canRetry(): boolean {
    return this.status === 'failed' && 
           this.retryCount < this.maxRetries && 
           (!this.nextRetryAt || new Date() >= this.nextRetryAt);
  }

  start(): void {
    this.status = 'processing';
    this.startedAt = new Date();
    this.progress = 0;
    this.processedRecords = 0;
  }

  updateProgressCount(processed: number, total: number): void {
    this.processedRecords = processed;
    this.totalRecords = total;
    this.progress = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : 100;
  }

  complete(filePath: string, fileSize: number, downloadUrl: string): void {
    this.status = 'completed';
    this.completedAt = new Date();
    this.progress = 100;
    this.filePath = filePath;
    this.fileSize = fileSize;
    this.downloadUrl = downloadUrl;
    this.errorMessage = null;
    this.errorStack = null;
  }

  fail(error: Error): void {
    this.status = 'failed';
    this.completedAt = new Date();
    this.errorMessage = error.message;
    this.errorStack = error.stack;
    
    if (this.retryCount < this.maxRetries) {
      this.retryCount++;
      const delayMinutes = Math.pow(2, this.retryCount);
      const nextRetry = new Date();
      nextRetry.setMinutes(nextRetry.getMinutes() + delayMinutes);
      this.nextRetryAt = nextRetry;
    }
  }

  cancel(): void {
    if (this.status === 'pending' || this.status === 'processing') {
      this.status = 'cancelled';
      this.completedAt = new Date();
      this.errorMessage = '浠诲姟琚敤鎴峰彇娑�';
    }
  }

  recordDownload(): void {
    this.downloadCount++;
    this.lastDownloadAt = new Date();
  }

  toResponseDto(): any {
    return {
      id: this.id,
      userId: this.userId,
      name: this.name,
      entity: this.entity,
      format: this.format,
      status: this.status,
      progress: this.progress,
      totalRecords: this.totalRecords,
      processedRecords: this.processedRecords,
      fileSize: this.fileSize,
      downloadUrl: this.downloadUrl,
      downloadCount: this.downloadCount,
      lastDownloadAt: this.lastDownloadAt,
      errorMessage: this.errorMessage,
      retryCount: this.retryCount,
      maxRetries: this.maxRetries,
      nextRetryAt: this.nextRetryAt,
      priority: this.priority,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      expiresAt: this.expiresAt,
      isExpired: this.isExpired(),
      canRetry: this.canRetry(),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}