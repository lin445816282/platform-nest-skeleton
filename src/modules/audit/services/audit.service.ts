import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual, In, Like } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AuditLog } from '../entities/audit-log.entity';
import { DynamicQueryDto } from '../../dynamic-crud/dtos/dynamic-query.dto';
import { QueryBuilder } from '../../dynamic-crud/builders/query-builder';

export interface AuditEvent {
  userId?: string;
  action: string;
  target: string;
  targetId?: string;
  description?: string;
  payloadBefore?: any;
  payloadAfter?: any;
  ip: string;
  userAgent?: string;
  httpMethod?: string;
  requestPath?: string;
  requestParams?: any;
  responseStatus?: number;
  responseData?: any;
  executionTime?: number;
  traceId: string;
  sessionId?: string;
  deviceFingerprint?: string;
  location?: string;
  riskLevel?: 'low' | 'medium' | 'high';
  isSuccess?: boolean;
  errorMessage?: string;
  errorStack?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    @Inject(forwardRef(() => QueryBuilder))
    private readonly queryBuilder: QueryBuilder<AuditLog>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async log(event: AuditEvent): Promise<AuditLog> {
    try {
      const lastLog = await this.getLastAuditLog();
      
      const auditLog = this.auditLogRepository.create({
        userId: event.userId,
        action: event.action,
        target: event.target,
        targetId: event.targetId,
        description: event.description,
        payloadBefore: AuditLog.sanitizeSensitiveData(event.payloadBefore),
        payloadAfter: AuditLog.sanitizeSensitiveData(event.payloadAfter),
        ip: event.ip,
        userAgent: event.userAgent,
        httpMethod: event.httpMethod,
        requestPath: event.requestPath,
        requestParams: AuditLog.sanitizeSensitiveData(event.requestParams),
        responseStatus: event.responseStatus,
        responseData: AuditLog.sanitizeSensitiveData(event.responseData),
        executionTime: event.executionTime,
        traceId: event.traceId,
        sessionId: event.sessionId,
        deviceFingerprint: event.deviceFingerprint,
        location: event.location,
        riskLevel: event.riskLevel || 'low',
        isSuccess: event.isSuccess !== false,
        errorMessage: event.errorMessage,
        errorStack: event.errorStack,
      });

      auditLog.blockHeight = lastLog ? lastLog.blockHeight + 1 : 1;
      auditLog.previousHash = lastLog ? lastLog.currentHash : '0'.repeat(64);
      auditLog.currentHash = this.calculateHash(auditLog);

      const savedLog = await this.auditLogRepository.save(auditLog);

      this.eventEmitter.emit('audit.recorded', {
        logId: savedLog.id,
        action: savedLog.action,
        target: savedLog.target,
        userId: savedLog.userId,
        timestamp: savedLog.createdAt,
      });

      await this.redis.setex(
        'audit:last_log',
        3600,
        JSON.stringify({
          id: savedLog.id,
          currentHash: savedLog.currentHash,
          blockHeight: savedLog.blockHeight,
        }),
      );

      return savedLog;
    } catch (error) {
      console.error('瀹¤鏃ュ織璁板綍澶辫触:', error);
      
      this.eventEmitter.emit('audit.error', {
        error: error.message,
        event,
        timestamp: new Date(),
      });

      throw error;
    }
  }

  async find(query: DynamicQueryDto): Promise<any> {
    try {
      const options = await this.queryBuilder.buildFindOptions(
        this.auditLogRepository,
        query,
        'audit_logs',
      );

      const [logs, total] = await this.auditLogRepository.findAndCount(options);

      return {
        items: logs.map(log => log.toResponseDto()),
        total,
        page: query.pagination?.page || 1,
        size: query.pagination?.size || 20,
        totalPages: Math.ceil(total / (query.pagination?.size || 20)),
      };
    } catch (error) {
      throw new Error(`鏌ヨ瀹¤鏃ュ織澶辫触: ${error.message}`);
    }
  }

  async findOne(id: string): Promise<AuditLog> {
    const log = await this.auditLogRepository.findOne({ where: { id } });

    if (!log) {
      throw new Error(`瀹¤鏃ュ織涓嶅瓨鍦�: ${id}`);
    }

    return log;
  }

  async verifyChain(): Promise<{ isValid: boolean; tamperedBlocks: number[]; totalBlocks: number }> {
    try {
      const logs = await this.auditLogRepository.find({
        order: { blockHeight: 'ASC' },
      });

      const verification = AuditLog.verifyChain(logs);

      return {
        ...verification,
        totalBlocks: logs.length,
      };
    } catch (error) {
      throw new Error(`楠岃瘉闃茬鏀归摼澶辫触: ${error.message}`);
    }
  }

  async export(
    startDate?: Date,
    endDate?: Date,
    format: 'json' | 'csv' = 'json',
  ): Promise<string> {
    try {
      const where: any = {};
      
      if (startDate && endDate) {
        where.createdAt = Between(startDate, endDate);
      } else if (startDate) {
        where.createdAt = MoreThanOrEqual(startDate);
      } else if (endDate) {
        where.createdAt = LessThanOrEqual(endDate);
      }

      const logs = await this.auditLogRepository.find({
        where,
        order: { createdAt: 'DESC' },
        take: 10000,
      });

      if (format === 'csv') {
        return this.convertToCSV(logs);
      } else {
        return JSON.stringify(logs.map(log => log.toResponseDto()), null, 2);
      }
    } catch (error) {
      throw new Error(`瀵煎嚭瀹¤鏃ュ織澶辫触: ${error.message}`);
    }
  }

  async getStatistics(
    startDate?: Date,
    endDate?: Date,
  ): Promise<any> {
    try {
      const where: any = {};
      
      if (startDate && endDate) {
        where.createdAt = Between(startDate, endDate);
      }

      const [
        total,
        successCount,
        errorCount,
        userActions,
        topActions,
        riskDistribution,
      ] = await Promise.all([
        this.auditLogRepository.count({ where }),
        this.auditLogRepository.count({ where: { ...where, isSuccess: true } }),
        this.auditLogRepository.count({ where: { ...where, isSuccess: false } }),
        this.getUserActionStats(where),
        this.getTopActions(where),
        this.getRiskDistribution(where),
      ]);

      return {
        total,
        successCount,
        errorCount,
        successRate: total > 0 ? (successCount / total) * 100 : 0,
        userActions,
        topActions,
        riskDistribution,
        timeRange: {
          startDate: startDate?.toISOString(),
          endDate: endDate?.toISOString(),
        },
      };
    } catch (error) {
      throw new Error(`鑾峰彇瀹¤缁熻淇℃伅澶辫触: ${error.message}`);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupOldLogs(): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 90);

      const result = await this.auditLogRepository
        .createQueryBuilder()
        .delete()
        .where('created_at < :cutoffDate', { cutoffDate })
        .execute();

      await this.log({
        action: 'audit.cleanup',
        target: 'audit_logs',
        description: `娓呯悊浜� ${result.affected} 鏉℃棫瀹¤鏃ュ織`,
        ip: 'system',
        traceId: `cleanup-${Date.now()}`,
        isSuccess: true,
      });

      console.log(`娓呯悊浜� ${result.affected} 鏉℃棫瀹¤鏃ュ織`);
    } catch (error) {
      console.error('娓呯悊鏃у璁℃棩蹇楀け璐�:', error);
    }
  }

  async search(
    keyword: string,
    page: number = 1,
    size: number = 20,
  ): Promise<any> {
    try {
      const [logs, total] = await this.auditLogRepository
        .createQueryBuilder('log')
        .where('log.action LIKE :keyword', { keyword: `%${keyword}%` })
        .orWhere('log.target LIKE :keyword', { keyword: `%${keyword}%` })
        .orWhere('log.description LIKE :keyword', { keyword: `%${keyword}%` })
        .orWhere('log.ip LIKE :keyword', { keyword: `%${keyword}%` })
        .orWhere('log.userAgent LIKE :keyword', { keyword: `%${keyword}%` })
        .orWhere('log.errorMessage LIKE :keyword', { keyword: `%${keyword}%` })
        .orderBy('log.createdAt', 'DESC')
        .skip((page - 1) * size)
        .take(size)
        .getManyAndCount();

      return {
        items: logs.map(log => log.toResponseDto()),
        total,
        page,
        size,
        totalPages: Math.ceil(total / size),
        keyword,
      };
    } catch (error) {
      throw new Error(`鎼滅储瀹¤鏃ュ織澶辫触: ${error.message}`);
    }
  }


  private async getLastAuditLog(): Promise<AuditLog | null> {
    const cached = await this.redis.get('audit:last_log');
    
    if (cached) {
      const cacheData = JSON.parse(cached);
      return this.auditLogRepository.findOne({ where: { id: cacheData.id } });
    }

    const lastLog = await this.auditLogRepository.findOne({
      order: { blockHeight: 'DESC' },
    });

    return lastLog;
  }

  private calculateHash(log: AuditLog): string {
    const data = {
      id: log.id,
      userId: log.userId,
      action: log.action,
      target: log.target,
      targetId: log.targetId,
      description: log.description,
      payloadBefore: JSON.stringify(log.payloadBefore),
      payloadAfter: JSON.stringify(log.payloadAfter),
      ip: log.ip,
      userAgent: log.userAgent,
      httpMethod: log.httpMethod,
      requestPath: log.requestPath,
      requestParams: JSON.stringify(log.requestParams),
      responseStatus: log.responseStatus,
      responseData: JSON.stringify(log.responseData),
      executionTime: log.executionTime,
      traceId: log.traceId,
      sessionId: log.sessionId,
      deviceFingerprint: log.deviceFingerprint,
      location: log.location,
      riskLevel: log.riskLevel,
      isSuccess: log.isSuccess,
      errorMessage: log.errorMessage,
      errorStack: log.errorStack,
      previousHash: log.previousHash,
      blockHeight: log.blockHeight,
      createdAt: log.createdAt?.toISOString(),
    };

    const dataString = JSON.stringify(data);
    return require('crypto').createHash('sha256').update(dataString).digest('hex');
  }

  private convertToCSV(logs: AuditLog[]): string {
    const headers = [
      'ID',
      '鐢ㄦ埛ID',
      '鎿嶄綔绫诲瀷',
      '鎿嶄綔鐩爣',
      '鐩爣ID',
      '鎻忚堪',
      'IP鍦板潃',
      '鐢ㄦ埛浠ｇ悊',
      '璇锋眰鏂规硶',
      '璇锋眰璺緞',
      '鍝嶅簲鐘舵€�',
      '鎵ц鏃堕棿(ms)',
      '杩借釜ID',
      '椋庨櫓绛夌骇',
      '鏄惁鎴愬姛',
      '閿欒淇℃伅',
      '鍓嶅搱甯�',
      '褰撳墠鍝堝笇',
      '鍖哄潡閾鹃珮搴�',
      '鍒涘缓鏃堕棿',
    ];

    const rows = logs.map(log => [
      log.id,
      log.userId || '',
      log.action,
      log.target,
      log.targetId || '',
      log.description || '',
      log.ip,
      log.userAgent || '',
      log.httpMethod || '',
      log.requestPath || '',
      log.responseStatus || '',
      log.executionTime || '',
      log.traceId,
      log.riskLevel,
      log.isSuccess ? '鏄�' : '鍚�',
      log.errorMessage || '',
      log.previousHash,
      log.currentHash,
      log.blockHeight,
      log.createdAt.toISOString(),
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    return csvContent;
  }

  private async getUserActionStats(where: any): Promise<any[]> {
    const result = await this.auditLogRepository
      .createQueryBuilder('log')
      .select('log.userId', 'userId')
      .addSelect('COUNT(log.id)', 'actionCount')
      .addSelect('SUM(CASE WHEN log.isSuccess THEN 1 ELSE 0 END)', 'successCount')
      .addSelect('SUM(CASE WHEN NOT log.isSuccess THEN 1 ELSE 0 END)', 'errorCount')
      .where(where)
      .groupBy('log.userId')
      .orderBy('actionCount', 'DESC')
      .limit(10)
      .getRawMany();

    return result.map(row => ({
      userId: row.userId,
      actionCount: parseInt(row.actionCount),
      successCount: parseInt(row.successCount),
      errorCount: parseInt(row.errorCount),
      successRate: parseInt(row.actionCount) > 0 
        ? (parseInt(row.successCount) / parseInt(row.actionCount)) * 100 
        : 0,
    }));
  }

  private async getTopActions(where: any): Promise<any[]> {
    const result = await this.auditLogRepository
      .createQueryBuilder('log')
      .select('log.action', 'action')
      .addSelect('COUNT(log.id)', 'count')
      .addSelect('AVG(log.executionTime)', 'avgExecutionTime')
      .addSelect('SUM(CASE WHEN log.isSuccess THEN 1 ELSE 0 END)', 'successCount')
      .where(where)
      .groupBy('log.action')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany();

    return result.map(row => ({
      action: row.action,
      count: parseInt(row.count),
      avgExecutionTime: parseFloat(row.avgExecutionTime) || 0,
      successCount: parseInt(row.successCount),
      successRate: parseInt(row.count) > 0 
        ? (parseInt(row.successCount) / parseInt(row.count)) * 100 
        : 0,
    }));
  }

  private async getRiskDistribution(where: any): Promise<any> {
    const result = await this.auditLogRepository
      .createQueryBuilder('log')
      .select('log.riskLevel', 'riskLevel')
      .addSelect('COUNT(log.id)', 'count')
      .where(where)
      .groupBy('log.riskLevel')
      .getRawMany();

    const distribution = {
      low: 0,
      medium: 0,
      high: 0,
    };

    result.forEach(row => {
      distribution[row.riskLevel] = parseInt(row.count);
    });

    const total = Object.values(distribution).reduce((sum, count) => sum + count, 0);

    return {
      distribution,
      total,
      percentages: {
        low: total > 0 ? (distribution.low / total) * 100 : 0,
        medium: total > 0 ? (distribution.medium / total) * 100 : 0,
        high: total > 0 ? (distribution.high / total) * 100 : 0,
      },
    };
  }
}