// @ts-nocheck

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { ExportTask } from '../entities/export-task.entity';
import { ExportRequestDto } from '../dtos/dashboard.dto';
import { DynamicCrudService } from '../../dynamic-crud/services/dynamic-crud.service';
import { QueryBuilder } from '../../dynamic-crud/builders/query-builder';

@Injectable()
export class ExportService {
  private readonly exportDir: string;

  constructor(
    @InjectRepository(ExportTask)
    private readonly exportTaskRepository: Repository<ExportTask>,
    @InjectQueue('export') private readonly exportQueue: Queue,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
    private readonly dynamicCrudService: DynamicCrudService<any>,
    private readonly queryBuilder: QueryBuilder<any>,
  ) {
    this.exportDir = path.join(process.cwd(), 'exports');
    if (!fs.existsSync(this.exportDir)) {
      fs.mkdirSync(this.exportDir, { recursive: true });
    }
  }

  async createExportTask(
    userId: string,
    request: ExportRequestDto,
  ): Promise<ExportTask> {
    try {
       await this.checkConcurrentLimit(userId);

      const task = this.exportTaskRepository.create({
        userId,
        name: request.name,
        entity: request.entity,
        format: request.format,
        queryParams: request.query || {},
        selectFields: request.selectFields,
        columnConfig: request.columnConfig,
        priority: request.priority,
        notificationConfig: request.notificationConfig,
      });

      const savedTask = await this.exportTaskRepository.save(task);

       await this.exportQueue.add(
        `export:${savedTask.id}`,
        {
          taskId: savedTask.id,
          userId,
          request,
        },
        {
          jobId: savedTask.id,
          priority: this.getQueuePriority(request.priority),
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
        },
      );

      this.eventEmitter.emit('export.task.created', {
        taskId: savedTask.id,
        userId,
        entity: request.entity,
        format: request.format,
        timestamp: new Date(),
      });

      return savedTask;
    } catch (error) {
      this.eventEmitter.emit('export.task.create.error', {
        userId,
        request,
        error: error.message,
        timestamp: new Date(),
      });

      throw new BadRequestException(`闁告帗绋戠紓鎾垛偓鐢靛帶閸ゎ厽绂掔拠鎻掝潳濠㈡儼绮剧憴锟�: ${error.message}`);
    }
  }

  async getExportTasks(
    userId: string,
    page: number = 1,
    size: number = 20,
    filters?: any,
  ): Promise<{ items: ExportTask[]; total: number; page: number; size: number }> {
    const where: any = { userId };

    if (filters) {
      if (filters.status) {
        where.status = filters.status;
      }
      if (filters.entity) {
        where.entity = filters.entity;
      }
      if (filters.format) {
        where.format = filters.format;
      }
      if (filters.startDate && filters.endDate) {
        where.createdAt = {
          $between: [new Date(filters.startDate), new Date(filters.endDate)],
        };
      }
    }

    const [tasks, total] = await this.exportTaskRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * size,
      take: size,
    });

    return {
      items: tasks.map(task => task.toResponseDto()),
      total,
      page,
      size,
    };
  }

  async getExportTask(taskId: string, userId: string): Promise<ExportTask> {
    const task = await this.exportTaskRepository.findOne({
      where: { id: taskId, userId },
    });

    if (!task) {
      throw new NotFoundException('閻庣數鍘ч崵顓熺鐠囨彃顫ゅ☉鎾崇Т閻°劑宕�?');
    }

    return task.toResponseDto();
  }

  async cancelExportTask(taskId: string, userId: string): Promise<void> {
    const task = await this.exportTaskRepository.findOne({
      where: { id: taskId, userId },
    });

    if (!task) {
      throw new NotFoundException('閻庣數鍘ч崵顓熺鐠囨彃顫ゅ☉鎾崇Т閻°劑宕�?');
    }

    if (task.status !== 'pending' && task.status !== 'processing') {
      throw new BadRequestException('闁告瑯浜ｉ崗姗€宕ｉ弽銊ョ€垫澘鎳庨ˇ鈺呮偠閸℃ê鐏楀璺哄閹﹥绋夐鐘崇暠濞寸姾顕ф慨锟�');
    }

    task.cancel();
    await this.exportTaskRepository.save(task);

    const job = await this.exportQueue.getJob(taskId);
    if (job) {
      await job.remove();
    }

    this.eventEmitter.emit('export.task.cancelled', {
      taskId,
      userId,
      timestamp: new Date(),
    });
  }

  async retryExportTask(taskId: string, userId: string): Promise<ExportTask> {
    const task = await this.exportTaskRepository.findOne({
      where: { id: taskId, userId },
    });

    if (!task) {
      throw new NotFoundException('閻庣數鍘ч崵顓熺鐠囨彃顫ゅ☉鎾崇Т閻°劑宕�?');
    }

    if (!task.canRetry()) {
      throw new BadRequestException('濞寸姾顕ф慨鐔哥▔瀹ュ懎璁查梺鎻掔Х閻︼拷');
    }

     task.status = 'pending';
    task.errorMessage = null;
    task.errorStack = null;
    task.nextRetryAt = null;

    const updatedTask = await this.exportTaskRepository.save(task);

     await this.exportQueue.add(
      `export:${taskId}:retry`,
      {
        taskId,
        userId,
        retryCount: task.retryCount,
      },
      {
        jobId: `${taskId}:retry:${task.retryCount}`,
        priority: this.getQueuePriority(task.priority),
        attempts: 1,
                delay: 1000, },
    );

    return updatedTask.toResponseDto();
  }

  async downloadExportFile(taskId: string, userId: string): Promise<{ filePath: string; fileName: string }> {
    const task = await this.exportTaskRepository.findOne({
      where: { id: taskId, userId },
    });

    if (!task) {
      throw new NotFoundException('閻庣數鍘ч崵顓熺鐠囨彃顫ゅ☉鎾崇Т閻°劑宕�?');
    }

    if (task.status !== 'completed') {
      throw new BadRequestException('閻庣數鍘ч崵顓熺鐠囨彃顫ら柡鍫簻閻ｎ剟骞�?');
    }

    if (!task.filePath || !fs.existsSync(task.filePath)) {
      throw new NotFoundException('閻庣數鍘ч崵顓㈠棘閸ワ附顐藉☉鎾崇Т閻°劑宕�?');
    }

    task.recordDownload();
    await this.exportTaskRepository.save(task);

    const fileName = path.basename(task.filePath);

    return {
      filePath: task.filePath,
      fileName,
    };
  }

  async processExportTask(taskId: string): Promise<void> {
    const task = await this.exportTaskRepository.findOne({
      where: { id: taskId },
    });

    if (!task) {
      throw new Error(`閻庣數鍘ч崵顓熺鐠囨彃顫ゅ☉鎾崇Т閻°劑宕�? ${taskId}`);
    }

    try {
       task.start();
      await this.exportTaskRepository.save(task);

      const queryResult = await this.dynamicCrudService.find(
        task.queryParams,
        task.entity,
      );

      const items = queryResult.items || [];
      task.totalRecords = items.length;

      const exportResult = await this.generateExportFile(task, items);

      task.complete(
        exportResult.filePath,
        exportResult.fileSize,
        exportResult.downloadUrl,
      );

      await this.exportTaskRepository.save(task);

      await this.sendExportNotification(task);

      this.eventEmitter.emit('export.task.completed', {
        taskId: task.id,
        userId: task.userId,
        entity: task.entity,
        format: task.format,
        fileSize: task.fileSize,
        recordCount: task.totalRecords,
        timestamp: new Date(),
      });

    } catch (error) {
      task.fail(error);
      await this.exportTaskRepository.save(task);

      this.eventEmitter.emit('export.task.failed', {
        taskId: task.id,
        userId: task.userId,
        error: error.message,
        retryCount: task.retryCount,
        timestamp: new Date(),
      });

      throw error;
    }
  }

  async cleanupExpiredExports(): Promise<{ deletedFiles: number; deletedTasks: number }> {
    try {
      const expiredTasks = await this.exportTaskRepository.find({
        where: {
          expiresAt: {
            lt: new Date(),
          },
          status: 'completed',
        },
      });

      let deletedFiles = 0;
      let deletedTasks = 0;

      for (const task of expiredTasks) {
        if (task.filePath && fs.existsSync(task.filePath)) {
          fs.unlinkSync(task.filePath);
          deletedFiles++;
        }

        await this.exportTaskRepository.remove(task);
        deletedTasks++;
      }

      this.eventEmitter.emit('export.cleanup.completed', {
        deletedFiles,
        deletedTasks,
        timestamp: new Date(),
      });

      return { deletedFiles, deletedTasks };
    } catch (error) {
      this.eventEmitter.emit('export.cleanup.error', {
        error: error.message,
        timestamp: new Date(),
      });

      throw new Error(`婵炴挸鎳愰幃濠冩交閸ャ劍鍩傞悗鐢靛帶閸ゎ參寮崶锔筋偨濠㈡儼绮剧憴锟�: ${error.message}`);
    }
  }

  async getExportStatistics(userId?: string): Promise<any> {
    const cacheKey = `export:stats:${userId || 'all'}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    try {
      const where: any = {};
      if (userId) {
        where.userId = userId;
      }

      const [
        totalTasks,
        completedTasks,
        failedTasks,
        pendingTasks,
        totalFileSize,
        recentTasks,
        formatDistribution,
      ] = await Promise.all([
        this.exportTaskRepository.count({ where }),
        this.exportTaskRepository.count({ where: { ...where, status: 'completed' } }),
        this.exportTaskRepository.count({ where: { ...where, status: 'failed' } }),
        this.exportTaskRepository.count({ where: { ...where, status: 'pending' } }),
        this.getTotalFileSize(where),
        this.getRecentTasks(where),
        this.getFormatDistribution(where),
      ]);

      const stats = {
        totalTasks,
        completedTasks,
        failedTasks,
        pendingTasks,
        successRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
        totalFileSize,
        recentTasks,
        formatDistribution,
        generatedAt: new Date().toISOString(),
      };

      await this.redis.setex(cacheKey, 300, JSON.stringify(stats));

      return stats;
    } catch (error) {
      throw new Error(`闁兼儳鍢茶ぐ鍥┾偓鐢靛帶閸ゎ厾绱掗悢娲诲悁濞ｅ洠鍓濇导鍛緞鏉堫偉袝: ${error.message}`);
    }
  }


  private async checkConcurrentLimit(userId: string): Promise<void> {
    const key = `export:concurrent:${userId}`;
    const concurrentTasks = await this.redis.get(key);

    if (concurrentTasks && parseInt(concurrentTasks) >= 5) {
      throw new BadRequestException('妤犵偠娉涜ぐ鍌溾偓鐢靛帶閸ゎ厽绂掔拠鎻掝潳闁轰椒鍗抽崳鐑樻綇閹冪厒濞戞挸锕娲晬?濞戞搩浜风槐锟�');
    }

    await this.redis.expire(key, 300);
  }

  private getQueuePriority(priority: string): number {
    switch (priority) {
      case 'urgent': return 1;
      case 'high': return 2;
      case 'normal': return 3;
      case 'low': return 4;
      default: return 3;
    }
  }

  private async generateExportFile(
    task: ExportTask,
    data: any[],
  ): Promise<{ filePath: string; fileSize: number; downloadUrl: string }> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `${task.entity}_${timestamp}.${task.format}`;
    const filePath = path.join(this.exportDir, fileName);

    switch (task.format) {
      case 'excel':
        await this.generateExcelFile(filePath, data, task.columnConfig);
        break;
      case 'csv':
        await this.generateCsvFile(filePath, data, task.columnConfig);
        break;
      case 'json':
        await this.generateJsonFile(filePath, data);
        break;
      case 'pdf':
        await this.generatePdfFile(filePath, data, task.columnConfig);
        break;
      default:
        throw new Error(`濞戞挸绉甸弫顕€骞愭担鐑樼暠閻庣數鍘ч崵顓㈠冀閻撳海纭€: ${task.format}`);
    }

    const stats = fs.statSync(filePath);
    const fileSize = stats.size;

    const downloadUrl = `/api/v1/dashboard/exports/download/${task.id}`;

    return { filePath, fileSize, downloadUrl };
  }

  private async generateExcelFile(
    filePath: string,
    data: any[],
    columnConfig?: any[],
  ): Promise<void> {
    await this.generateCsvFile(filePath, data, columnConfig);
  }

  private async generateCsvFile(
    filePath: string,
    data: any[],
    columnConfig?: any[],
  ): Promise<void> {
    if (data.length === 0) {
      fs.writeFileSync(filePath, '');
      return;
    }

    const headers = columnConfig 
      ? columnConfig.map(col => col.title || col.field)
      : Object.keys(data[0]);

    const rows = data.map(item => {
      const row = headers.map(header => {
        const field = columnConfig 
          ? columnConfig.find(col => col.title === header)?.field || header
          : header;
        
        const value = item[field];
        return value !== undefined && value !== null 
          ? `"${String(value).replace(/"/g, '""')}"`
          : '';
      });
      return row.join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    fs.writeFileSync(filePath, csvContent, 'utf8');
  }

  private async generateJsonFile(filePath: string, data: any[]): Promise<void> {
    const jsonContent = JSON.stringify(data, null, 2);
    fs.writeFileSync(filePath, jsonContent, 'utf8');
  }

  private async generatePdfFile(
    filePath: string,
    data: any[],
    columnConfig?: any[],
  ): Promise<void> {
    const textContent = data.map(item => JSON.stringify(item)).join('\n');
    fs.writeFileSync(filePath, textContent, 'utf8');
  }

  private async sendExportNotification(task: ExportTask): Promise<void> {
    if (!task.notificationConfig) {
      return;
    }

    const notification = {
      taskId: task.id,
      taskName: task.name,
      status: task.status,
      downloadUrl: task.downloadUrl,
      fileSize: task.fileSize,
      recordCount: task.totalRecords,
      completedAt: task.completedAt,
    };

    if (task.notificationConfig.email) {
      this.eventEmitter.emit('notification.email', {
                to: task.userId, subject: `閻庣數鍘ч崵顓熺鐠囨彃顫ら悗鐟版湰閸拷: ${task.name}`,
        template: 'export-completed',
        data: notification,
      });
    }

    if (task.notificationConfig.webhook) {
      try {
        console.log(`Sending webhook to: ${task.notificationConfig.webhook}`);
      } catch (error) {
        console.error('Webhook闁告瑦鍨块埀顑跨閵囨垹鎷�?', error);
      }
    }
  }

  private async getTotalFileSize(where: any): Promise<number> {
    const result = await this.exportTaskRepository
      .createQueryBuilder('task')
      .select('SUM(task.fileSize)', 'totalSize')
      .where(where)
      .andWhere('task.status = :status', { status: 'completed' })
      .getRawOne();

    return parseInt(result?.totalSize || '0');
  }

  private async getRecentTasks(where: any): Promise<any[]> {
    const tasks = await this.exportTaskRepository.find({
      where,
      order: { createdAt: 'DESC' },
      take: 10,
    });

    return tasks.map(task => ({
      id: task.id,
      name: task.name,
      entity: task.entity,
      format: task.format,
      status: task.status,
      progress: task.progress,
      createdAt: task.createdAt,
    }));
  }

  private async getFormatDistribution(where: any): Promise<any> {
    const result = await this.exportTaskRepository
      .createQueryBuilder('task')
      .select('task.format', 'format')
      .addSelect('COUNT(task.id)', 'count')
      .addSelect('SUM(task.fileSize)', 'totalSize')
      .where(where)
      .groupBy('task.format')
      .getRawMany();

    const totalCount = result.reduce((sum, row) => sum + parseInt(row.count), 0);
    const totalSize = result.reduce((sum, row) => sum + parseInt(row.totalSize || '0'), 0);

    return result.map(row => ({
      format: row.format,
      count: parseInt(row.count),
      percentage: totalCount > 0 ? (parseInt(row.count) / totalCount) * 100 : 0,
      totalSize: parseInt(row.totalSize || '0'),
      sizePercentage: totalSize > 0 ? (parseInt(row.totalSize || '0') / totalSize) * 100 : 0,
    }));
  }

  async getQueueStatus(): Promise<any> {
    try {
      const [waiting, active, completed, failed, delayed] = await Promise.all([
        this.exportQueue.getWaitingCount(),
        this.exportQueue.getActiveCount(),
        this.exportQueue.getCompletedCount(),
        this.exportQueue.getFailedCount(),
        this.exportQueue.getDelayedCount(),
      ]);

      return {
        waiting,
        active,
        completed,
        failed,
        delayed,
        total: waiting + active + completed + failed + delayed,
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      throw new Error(`闁兼儳鍢茶ぐ鍥⒓閻斿嘲鐏欓柣妯垮煐閳ь兛绀侀妵鎴犳嫻? ${error.message}`);
    }
  }

  async cleanupQueue(): Promise<{ removedJobs: number }> {
    try {
      const completedCount = await this.exportQueue.getCompletedCount();
      let removedJobs = 0;

      if (completedCount > 1000) {
        const jobs = await this.exportQueue.getJobs(['completed'], 0, completedCount - 1000);
        for (const job of jobs) {
          await job.remove();
          removedJobs++;
        }
      }

      const failedCount = await this.exportQueue.getFailedCount();
      if (failedCount > 100) {
        const jobs = await this.exportQueue.getJobs(['failed'], 0, failedCount - 100);
        for (const job of jobs) {
          await job.remove();
          removedJobs++;
        }
      }

      return { removedJobs };
    } catch (error) {
      throw new Error(`婵炴挸鎳愰幃濠囨⒓閻斿嘲鐏欏鎯扮簿鐟欙拷: ${error.message}`);
    }
  }
}
