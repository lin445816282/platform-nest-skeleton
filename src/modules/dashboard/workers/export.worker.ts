// @ts-nocheck

import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { ExportService } from '../services/export.service';

@Injectable()
@Processor('export')
export class ExportWorker extends WorkerHost {
  private readonly logger = new Logger(ExportWorker.name);

  constructor(private readonly exportService: ExportService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { taskId, userId, request, retryCount } = job.data;
    
    this.logger.log(`Error: taskId userId retryCount || 0`);
    
    try {
      await this.exportService.processExportTask(taskId);
      
      this.logger.log(`${taskId}`);
      
      return {
        success: true,
        taskId,
        completedAt: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`${taskId}`, error.stack);
      
      const shouldRetry = this.shouldRetry(error, retryCount || 0);
      
      if (shouldRetry) {
        this.logger.warn(`${taskId}`);
        throw error;
      } else {
        this.logger.error(`${taskId}`);
        return {
          success: false,
          taskId,
          error: error.message,
          failedAt: new Date().toISOString(),
        };
      }
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job, result: any): void {
    this.logger.log(`${job.id}`, result);
    
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error): void {
    this.logger.error(`${job.id}`, error.stack);
    
  }

  @OnWorkerEvent('progress')
  onProgress(job: Job, progress: number): void {
    this.logger.debug(`Error: job.id progress`);
    
     }

  @OnWorkerEvent('active')
  onActive(job: Job): void {
    this.logger.log(`${job.id}`);
  }

  @OnWorkerEvent('waiting' as any)
  onWaiting(jobId: string | number): void {
    this.logger.debug(`${jobId}`);
  }

  @OnWorkerEvent('delayed' as any)
  onDelayed(job: Job): void {
    this.logger.debug(`${job.id}`);
  }

  @OnWorkerEvent('paused')
  onPaused(): void {
    this.logger.log('Worker闂佸搫妫楅崐鍛婄閿燂拷');
  }

  @OnWorkerEvent('resumed')
  onResumed(): void {
    this.logger.log('Worker闂佽鍘归崹褰捤囬敓锟');
  }

  @OnWorkerEvent('error')
  onError(error: Error): void {
    this.logger.error('Worker闂備焦瀵ч悷銊╊敋閿燂拷:', error.stack);
  }

  @OnWorkerEvent('closed')
  onClosed(): void {
    this.logger.log('Worker闂佺ǹ绻戞繛濠偽涢敓锟');
  }

  @OnWorkerEvent('drained')
  onDrained(): void {
    this.logger.log('Worker闂傚倸鍊界亸娆撴偪閿燂拷');
  }

  @OnWorkerEvent('ready')
  onReady(): void {
    this.logger.log('Worker闂佸憡鍨靛Λ妤吽囬鍌欑剨閺夊牃鏅涘畷锟');
  }

  @OnWorkerEvent('stalled')
  onStalled(jobId: string): void {
    this.logger.warn(`${jobId}`);
  }


  private shouldRetry(error: Error, retryCount: number): boolean {
     const maxRetries = 3;
    
    if (retryCount >= maxRetries) {
      return false;
    }

    const retryableErrors = [
      '缂傚倸鍟崹鍦垝閸洘鐓ユ繛鍡樺俯閸わ拷',
      '闁哄鏅濋崑鐐垫暜鐎靛憡鎯ラ柛娑卞枟椤︼拷',
      '闂佽桨鑳舵晶妤€鐣垫担瑙勫劅闁规儳婀辩粻楣冩煙閹帒鍔氶柕鍥ㄥ灩閹凤拷?',
      '婵炴垶鎸搁悺銊ヮ渻閸岀偛绠戠憸鏃堝极婵犲嫭瀚?',
    ];

    const errorMessage = error.message.toLowerCase();
    
    for (const retryableError of retryableErrors) {
      if (errorMessage.includes(retryableError.toLowerCase())) {
        return true;
      }
    }

     const nonRetryableErrors = [
      '闂佸搫顦崯鏉戭瀶閻戞鈻旂€广儱鐗嗛崰锟',
      '闂佸憡鐟ラ崐褰掑汲閻斿吋鐓ユ繛鍡樺俯閸わ拷',
      '闂佽桨鑳舵晶妤€鐣垫担鍦枖鐎广儱鎳愰幗鐘绘煕閿燂拷?',
      '婵°倗濮撮惌渚€鎯佹径瀣窞閺夊牜鍋夎',
    ];

    for (const nonRetryableError of nonRetryableErrors) {
      if (errorMessage.includes(nonRetryableError.toLowerCase())) {
        return false;
      }
    }

    return true;
  }

  private calculateRetryDelay(retryCount: number): number {
     const baseDelay = 5000;
    
    const delay = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay);
    
     const jitter = Math.random() * 0.3 * delay;
    return delay + jitter;
  }

  private getJobPriority(priority: string): number {
    switch (priority) {
      case 'urgent': return 1;
      case 'high': return 2;
      case 'normal': return 3;
      case 'low': return 4;
      default: return 3;
    }
  }

  async cleanupOldJobs(): Promise<void> {
    try {
      this.logger.log('閻庢鍠掗崑鎾斥攽椤旂⒈鍎愮紒鏂款煼閹爼宕卞Ο浼欑礈婵炲濮鹃褎鎱ㄩ敓锟...');
      
      
      this.logger.log('闂佸搫鍞查崒娑樺簥闂佸憡鏌￠崜婵堢博婵犳碍鍋犻柛鈩冾殘閺嗘岸鏌熼敓锟?');
    } catch (error) {
      this.logger.error('濠电偞鎸搁幊鎰板箖婵犲洤绫嶇憸宀勫箲閵忋倕绀夐柍銉у仺娴滃ジ鎮归敓锟?', error);
    }
  }

  async monitorQueueStatus(): Promise<any> {
    try {
      const stats = {
        timestamp: new Date().toISOString(),
      };

      this.logger.debug('闂傚倸鍟伴崰搴ㄥ垂椤忓牊鍋愰柤鍝ヮ暯閸嬶拷?', stats);
      
      return stats;
    } catch (error) {
      this.logger.error('闂佺儵鏅滈崹鍓佹暜閸洘鈷撻柣鏂垮槻閻忔瑩鏌ｅΟ鍨厫闁逞屽厸缁€渚€濡甸幋鐘冲?', error);
      return null;
    }
  }

  async processBatchExport(job: Job): Promise<any> {
    const { tasks, userId } = job.data;
    
    this.logger.log(`Error: tasks.length userId`);
    
    const results = [];
    
    for (const task of tasks) {
      try {
        const result = await this.exportService.processExportTask(task.taskId);
        results.push({
          taskId: task.taskId,
          success: true,
          result,
        });
      } catch (error) {
        results.push({
          taskId: task.taskId,
          success: false,
          error: error.message,
        });
      }
    }
    
    this.logger.log(`Batch results: ${results.filter(r => r.success).length}/${results.length} success`);
    return { results, total: tasks.length };
  }
}
