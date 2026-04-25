// @ts-nocheck

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';

import { AuditTrail } from '../entities/audit-trail.entity';

// DTO
import {
  AuditTrailCreateDto,
  AuditTrailResponseDto,
} from '../dtos/governance.dto';

@Injectable()
export class AuditTrailService {
  private readonly logger = new Logger(AuditTrailService.name);
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(AuditTrail)
    private readonly auditTrailRepository: Repository<AuditTrail>,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}


  async createAuditTrail(
    createDto: AuditTrailCreateDto,
  ): Promise<AuditTrailResponseDto> {
    try {
      const sanitizedDto = this.sanitizeSensitiveData(createDto);

      const auditTrail = this.auditTrailRepository.create({
        ...sanitizedDto,
        timestamp: new Date(),
        indexedEntityType: sanitizedDto.entityType,
        indexedEntityId: sanitizedDto.entityId,
        indexedUserId: sanitizedDto.userId,
        indexedAction: sanitizedDto.action,
        indexedTimestamp: new Date(),
      });

      await this.auditTrailRepository.save(auditTrail);

      await this.analyzeRisk(auditTrail);

      this.eventEmitter.emit('audit.trail.created', {
        auditTrailId: auditTrail.id,
        entityType: auditTrail.entityType,
        entityId: auditTrail.entityId,
        action: auditTrail.action,
        userId: auditTrail.userId,
      });

      return this.mapToResponseDto(auditTrail);
    } catch (error) {
      this.logger.error('鍒涘缓瀹¤璁板綍澶辫触', error.stack);
      throw error;
    }
  }


  async getAuditTrails(
    page: number = 1,
    size: number = 20,
    filters: {
      entityType?: string;
      entityId?: string;
      userId?: string;
      action?: string;
      startDate?: Date;
      endDate?: Date;
      severity?: string;
      outcome?: string;
    } = {},
  ): Promise<{ auditTrails: AuditTrailResponseDto[]; total: number }> {
    try {
      const skip = (page - 1) * size;
      const where: any = {};

      if (filters.entityType) {
        where.entityType = filters.entityType;
      }

      if (filters.entityId) {
        where.entityId = filters.entityId;
      }

      if (filters.userId) {
        where.userId = filters.userId;
      }

      if (filters.action) {
        where.action = filters.action;
      }

      if (filters.startDate || filters.endDate) {
        where.timestamp = {};
        if (filters.startDate) {
          where.timestamp.$gte = filters.startDate;
        }
        if (filters.endDate) {
          where.timestamp.$lte = filters.endDate;
        }
      }

      if (filters.severity) {
        where.severity = filters.severity;
      }

      if (filters.outcome) {
        where.outcome = filters.outcome;
      }

      const [auditTrails, total] = await this.auditTrailRepository.findAndCount({
        where,
        order: { timestamp: 'DESC' },
        skip,
        take: size,
      });

      const auditTrailResponses = auditTrails.map(trail => this.mapToResponseDto(trail));

      return {
        auditTrails: auditTrailResponses,
        total,
      };
    } catch (error) {
      this.logger.error('鑾峰彇瀹¤璁板綍鍒楄〃澶辫触', error.stack);
      throw error;
    }
  }


  async getAuditTrailDetail(
    auditTrailId: string,
  ): Promise<AuditTrailResponseDto | null> {
    try {
      const auditTrail = await this.auditTrailRepository.findOne({
        where: { id: auditTrailId },
      });

      if (!auditTrail) {
        return null;
      }

      return this.mapToResponseDto(auditTrail);
    } catch (error) {
      this.logger.error('鑾峰彇瀹¤璁板綍璇︽儏澶辫触', error.stack);
      throw error;
    }
  }


  async searchAuditTrails(
    query: string,
    page: number = 1,
    size: number = 20,
  ): Promise<{ auditTrails: AuditTrailResponseDto[]; total: number }> {
    try {
      const skip = (page - 1) * size;

      const [auditTrails, total] = await this.auditTrailRepository
        .createQueryBuilder('audit')
        .where('audit.entityType LIKE :query', { query: `%${query}%` })
        .orWhere('audit.entityId LIKE :query', { query: `%${query}%` })
        .orWhere('audit.userId LIKE :query', { query: `%${query}%` })
        .orWhere('audit.userName LIKE :query', { query: `%${query}%` })
        .orWhere('audit.userEmail LIKE :query', { query: `%${query}%` })
        .orWhere('audit.action LIKE :query', { query: `%${query}%` })
        .orWhere('audit.reason LIKE :query', { query: `%${query}%` })
        .orWhere('audit.notes LIKE :query', { query: `%${query}%` })
        .orderBy('audit.timestamp', 'DESC')
        .skip(skip)
        .take(size)
        .getManyAndCount();

      const auditTrailResponses = auditTrails.map(trail => this.mapToResponseDto(trail));

      return {
        auditTrails: auditTrailResponses,
        total,
      };
    } catch (error) {
      this.logger.error('鎼滅储瀹¤璁板綍澶辫触', error.stack);
      throw error;
    }
  }


  async archiveAuditTrail(
    userId: string,
    auditTrailId: string,
    reason: string,
  ): Promise<AuditTrailResponseDto> {
    try {
      const auditTrail = await this.auditTrailRepository.findOne({
        where: { id: auditTrailId },
      });

      if (!auditTrail) {
        throw new Error('瀹¤璁板綍涓嶅瓨鍦�');
      }

      if (auditTrail.isArchived) {
        throw new Error('瀹¤璁板綍宸插綊妗�');
      }

      auditTrail.isArchived = true;
      auditTrail.archivedAt = new Date();
      auditTrail.archivedBy = userId;
      auditTrail.archiveReason = reason;

      await this.auditTrailRepository.save(auditTrail);

      this.eventEmitter.emit('audit.trail.archived', {
        auditTrailId: auditTrail.id,
        userId,
        reason,
      });

      return this.mapToResponseDto(auditTrail);
    } catch (error) {
      this.logger.error('褰掓。瀹¤璁板綍澶辫触', error.stack);
      throw error;
    }
  }


  async validateCompliance(
    auditTrailId: string,
    validatorId: string,
    evidence: string,
  ): Promise<AuditTrailResponseDto> {
    try {
      const auditTrail = await this.auditTrailRepository.findOne({
        where: { id: auditTrailId },
      });

      if (!auditTrail) {
        throw new Error('瀹¤璁板綍涓嶅瓨鍦�');
      }

      if (!auditTrail.compliance) {
        auditTrail.compliance = {
          regulation: '',
          requirement: '',
          evidence: '',
          validated: false,
          validatedBy: '',
          validatedAt: new Date(),
        };
      }

      auditTrail.compliance.validated = true;
      auditTrail.compliance.validatedBy = validatorId;
      auditTrail.compliance.validatedAt = new Date();
      auditTrail.compliance.evidence = evidence;

      await this.auditTrailRepository.save(auditTrail);

      this.eventEmitter.emit('audit.trail.compliance.validated', {
        auditTrailId: auditTrail.id,
        validatorId,
        evidence,
      });

      return this.mapToResponseDto(auditTrail);
    } catch (error) {
      this.logger.error('楠岃瘉鍚堣鎬уけ璐�', error.stack);
      throw error;
    }
  }


  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupOldAuditTrails(): Promise<void> {
    try {
      this.logger.log('寮€濮嬫竻鐞嗘棫鐨勫璁¤褰�');

      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

      const oldAuditTrails = await this.auditTrailRepository.find({
        where: {
          timestamp: { $lt: oneYearAgo },
          isArchived: false,
          severity: { $in: ['debug', 'info'] },
        },
        take: 1000,
      });

      for (const auditTrail of oldAuditTrails) {
        try {
          await this.archiveAuditTrail('system', auditTrail.id, '鑷姩褰掓。涓€骞村墠鐨勯潪鍏抽敭璁板綍');
          this.logger.log(`褰掓。瀹¤璁板綍: ${auditTrail.id}`);
        } catch (error) {
          this.logger.error(`褰掓。瀹¤璁板綍澶辫触: ${auditTrail.id}`, error.stack);
        }
      }

      this.logger.log('鏃х殑瀹¤璁板綍娓呯悊瀹屾垚');
    } catch (error) {
      this.logger.error('娓呯悊鏃х殑瀹¤璁板綍澶辫触', error.stack);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async analyzeAuditPatterns(): Promise<void> {
    try {
      this.logger.log('寮€濮嬪垎鏋愬璁℃ā寮�');

      const oneHourAgo = new Date();
      oneHourAgo.setHours(oneHourAgo.getHours() - 1);

      const recentAudits = await this.auditTrailRepository.find({
        where: {
          timestamp: { $gte: oneHourAgo },
          severity: { $in: ['error', 'critical'] },
        },
      });

      const patterns = this.analyzeAnomalyPatterns(recentAudits);

      for (const pattern of patterns) {
        this.logger.warn(`妫€娴嬪埌寮傚父瀹¤妯″紡: ${pattern.type}`, pattern);
        
        await this.sendAnomalyNotification(pattern);
      }

      this.logger.log('瀹¤妯″紡鍒嗘瀽瀹屾垚');
    } catch (error) {
      this.logger.error('鍒嗘瀽瀹¤妯″紡澶辫触', error.stack);
    }
  }


  private sanitizeSensitiveData(createDto: AuditTrailCreateDto): AuditTrailCreateDto {
    const sanitized = { ...createDto };
    const redactedFields: string[] = [];

    if (sanitized.requestBody) {
      sanitized.requestBody = this.redactSensitiveFields(sanitized.requestBody, redactedFields);
    }

    if (sanitized.responseBody) {
      sanitized.responseBody = this.redactSensitiveFields(sanitized.responseBody, redactedFields);
    }

    if (sanitized.oldValues) {
      sanitized.oldValues = this.redactSensitiveFields(sanitized.oldValues, redactedFields);
    }

    if (sanitized.newValues) {
      sanitized.newValues = this.redactSensitiveFields(sanitized.newValues, redactedFields);
    }

    sanitized.redactedFields = redactedFields;
    sanitized.isSensitive = redactedFields.length > 0;

    return sanitized;
  }

  private redactSensitiveFields(obj: any, redactedFields: string[]): any {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }

    const sensitivePatterns = [
      /password/i,
      /token/i,
      /secret/i,
      /key/i,
      /credential/i,
      /ssn/i,
      /credit.?card/i,
      /cvv/i,
    ];

    const result = { ...obj };

    for (const key in result) {
      if (sensitivePatterns.some(pattern => pattern.test(key))) {
        if (typeof result[key] === 'string' && result[key].length > 0) {
          redactedFields.push(key);
          result[key] = '***REDACTED***';
        }
      } else if (typeof result[key] === 'object') {
        result[key] = this.redactSensitiveFields(result[key], redactedFields);
      }
    }

    return result;
  }

  private async analyzeRisk(auditTrail: AuditTrail): Promise<void> {
    try {
      let riskScore = 0;
      let anomalyDetected = false;
      let anomalyType = '';
      const recommendations: string[] = [];

      switch (auditTrail.severity) {
        case 'critical':
          riskScore += 10;
          break;
        case 'error':
          riskScore += 5;
          break;
        case 'warning':
          riskScore += 3;
          break;
        case 'info':
          riskScore += 1;
          break;
      }

      if (auditTrail.outcome === 'failure') {
        riskScore += 5;
      }

      const highRiskActions = ['delete', 'export', 'import', 'approve', 'reject'];
      if (highRiskActions.includes(auditTrail.action)) {
        riskScore += 3;
      }

      if (this.isSuspiciousActivity(auditTrail)) {
        riskScore += 8;
        anomalyDetected = true;
        anomalyType = 'suspicious_activity';
        recommendations.push('妫€鏌ョ敤鎴锋椿鍔ㄦ槸鍚﹀紓甯�');
      }

      if (this.isComplianceViolation(auditTrail)) {
        riskScore += 7;
        anomalyDetected = true;
        anomalyType = 'compliance_violation';
        recommendations.push('妫€鏌ュ悎瑙勬€ц姹�');
      }

      auditTrail.analysis = {
        riskScore,
        anomalyDetected,
        anomalyType,
        confidence: anomalyDetected ? 0.8 : 0.2,
        recommendations,
      };

      await this.auditTrailRepository.save(auditTrail);

      if (riskScore >= 10 && auditTrail.notifications?.onCritical) {
        for (const notification of auditTrail.notifications.onCritical) {
          await this.sendNotification(notification, {
            auditTrailId: auditTrail.id,
            riskScore,
            anomalyType,
            recommendations,
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch (error) {
      this.logger.error('鍒嗘瀽椋庨櫓澶辫触', error.stack);
    }
  }

  private isSuspiciousActivity(auditTrail: AuditTrail): boolean {
    const suspiciousPatterns = [
      auditTrail.action === 'login' && auditTrail.outcome === 'failure',
      this.isOutsideBusinessHours(auditTrail.timestamp) && 
        ['delete', 'export', 'import'].includes(auditTrail.action),
      this.isSuspiciousIp(auditTrail.ipAddress) && 
        ['delete', 'export', 'approve', 'reject'].includes(auditTrail.action),
    ];

    return suspiciousPatterns.some(pattern => pattern);
  }

  private isComplianceViolation(auditTrail: AuditTrail): boolean {
    const complianceRules = [
      auditTrail.action === 'export' && !auditTrail.userRole?.includes('admin'),
      auditTrail.isSensitive && !auditTrail.userRole?.includes('auditor'),
      !auditTrail.userId || !auditTrail.ipAddress,
    ];

    return complianceRules.some(rule => rule);
  }

  private isOutsideBusinessHours(timestamp: Date): boolean {
    const hour = timestamp.getHours();
    return hour < 9 || hour > 17; // 9 AM to 5 PM
  }

  private isSuspiciousIp(ipAddress?: string): boolean {
    if (!ipAddress) {
      return false;
    }

    const internalIpPatterns = [
      /^10\./,      // 10.0.0.0/8
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // 172.16.0.0/12
      /^192\.168\./, // 192.168.0.0/16
      /^127\./,      // 127.0.0.0/8
    ];

    return !internalIpPatterns.some(pattern => pattern.test(ipAddress));
  }

  private analyzeAnomalyPatterns(audits: AuditTrail[]): any[] {
    const patterns: any[] = [];

    const userGroups: Record<string, AuditTrail[]> = {};
    for (const audit of audits) {
      if (audit.userId) {
        if (!userGroups[audit.userId]) {
          userGroups[audit.userId] = [];
        }
        userGroups[audit.userId].push(audit);
      }
    }

    for (const [userId, userAudits] of Object.entries(userGroups)) {
      const failedActions = userAudits.filter(a => a.outcome === 'failure');
      if (failedActions.length >= 5) {
        patterns.push({
          type: 'high_failure_rate',
          userId,
          failureCount: failedActions.length,
          timeframe: '1 hour',
          severity: 'high',
        });
      }

      const sensitiveActions = userAudits.filter(a => 
        ['delete', 'export', 'import'].includes(a.action)
      );
      if (sensitiveActions.length >= 3) {
        patterns.push({
          type: 'high_sensitive_activity',
          userId,
          sensitiveActionCount: sensitiveActions.length,
          timeframe: '1 hour',
          severity: 'medium',
        });
      }
    }

    const ipGroups: Record<string, AuditTrail[]> = {};
    for (const audit of audits) {
      if (audit.ipAddress) {
        if (!ipGroups[audit.ipAddress]) {
          ipGroups[audit.ipAddress] = [];
        }
        ipGroups[audit.ipAddress].push(audit);
      }
    }

    for (const [ipAddress, ipAudits] of Object.entries(ipGroups)) {
      if (ipAudits.length >= 10) {
        patterns.push({
          type: 'high_activity_from_ip',
          ipAddress,
          activityCount: ipAudits.length,
          timeframe: '1 hour',
          severity: 'medium',
        });
      }
    }

    return patterns;
  }

  private async sendAnomalyNotification(pattern: any): Promise<void> {
    try {
      this.logger.log(`鍙戦€佸紓甯搁€氱煡: ${pattern.type}`, pattern);

    } catch (error) {
      this.logger.error('鍙戦€佸紓甯搁€氱煡澶辫触', error.stack);
    }
  }

  private async sendNotification(
    notification: any,
    data: any,
  ): Promise<void> {
    try {
      this.logger.log(`鍙戦€佸璁￠€氱煡: ${notification.type} -> ${notification.target}`, data);

    } catch (error) {
      this.logger.error('鍙戦€侀€氱煡澶辫触', error.stack);
    }
  }

  private mapToResponseDto(auditTrail: AuditTrail): AuditTrailResponseDto {
    return {
      id: auditTrail.id,
      entityType: auditTrail.entityType,
      entityId: auditTrail.entityId,
      action: auditTrail.action,
      userId: auditTrail.userId,
      userName: auditTrail.userName,
      userEmail: auditTrail.userEmail,
      userRole: auditTrail.userRole,
      ipAddress: auditTrail.ipAddress,
      userAgent: auditTrail.userAgent,
      endpoint: auditTrail.endpoint,
      httpMethod: auditTrail.httpMethod,
      statusCode: auditTrail.statusCode,
      requestHeaders: auditTrail.requestHeaders,
      requestBody: auditTrail.requestBody,
      responseBody: auditTrail.responseBody,
      queryParams: auditTrail.queryParams,
      pathParams: auditTrail.pathParams,
      oldValues: auditTrail.oldValues,
      newValues: auditTrail.newValues,
      changedFields: auditTrail.changedFields,
      reason: auditTrail.reason,
      notes: auditTrail.notes,
      severity: auditTrail.severity,
      outcome: auditTrail.outcome,
      processingTimeMs: auditTrail.processingTimeMs,
      responseSize: auditTrail.responseSize,
      requestSize: auditTrail.requestSize,
      metadata: auditTrail.metadata,
      tags: auditTrail.tags,
      isSensitive: auditTrail.isSensitive,
      redactedFields: auditTrail.redactedFields,
      compliance: auditTrail.compliance,
      relatedAudits: auditTrail.relatedAudits,
      notifications: auditTrail.notifications,
      analysis: auditTrail.analysis,
      isArchived: auditTrail.isArchived,
      archivedAt: auditTrail.archivedAt,
      archivedBy: auditTrail.archivedBy,
      archiveReason: auditTrail.archiveReason,
      timestamp: auditTrail.timestamp,
      createdBy: auditTrail.createdBy,
    };
  }
}