// @ts-nocheck

import { Injectable, Logger, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as crypto from 'crypto';

import { ApiKey } from '../entities/api-key.entity';
import { CreateApiKeyDto, UpdateApiKeyDto, BatchApiKeyOperationDto } from '../dtos/api-key.dto';

@Injectable()
export class ApiKeyService {
  private readonly logger = new Logger(ApiKeyService.name);

  constructor(
    @InjectRepository(ApiKey)
    private readonly apiKeyRepository: Repository<ApiKey>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(userId: string, createDto: CreateApiKeyDto): Promise<ApiKey> {
    try {
      const existingKey = await this.apiKeyRepository.findOne({
        where: { name: createDto.name, createdBy: userId, deletedAt: null },
      });

      if (existingKey) {
        throw new ConflictException('API key already exists');
      }

      const apiKey = this.apiKeyRepository.create({
        ...createDto,
        key: crypto.randomBytes(32).toString('hex'),
        secret: crypto.randomBytes(48).toString('hex'),
        createdBy: userId,
      });

      const savedApiKey = await this.apiKeyRepository.save(apiKey);
      this.logger.log(`API key created: ${savedApiKey.id}`);

      this.eventEmitter.emit('api.key.created', {
        apiKeyId: savedApiKey.id,
        userId,
        name: savedApiKey.name,
      });

      return savedApiKey;
    } catch (error) {
      this.logger.error(`${error.message}`, error.stack);
      throw error;
    }
  }

  async findAll(userId: string, queryDto: any): Promise<[ApiKey[], number]> {
    try {
      const queryBuilder = this.apiKeyRepository.createQueryBuilder('apiKey')
        .where('apiKey.createdBy = :userId', { userId })
        .andWhere('apiKey.deletedAt IS NULL');

      if (queryDto.search) {
        queryBuilder.andWhere('apiKey.name LIKE :search', { search: `%${queryDto.search}%` });
      }

      if (queryDto.status) {
        queryBuilder.andWhere('apiKey.status = :status', { status: queryDto.status });
      }

      const sortBy = queryDto.sortBy || 'createdAt';
      const sortOrder = (queryDto as any).sortOrder || 'DESC';
      queryBuilder.orderBy(`apiKey.${sortBy}`, sortOrder);

      const page = queryDto.page || 1;
      const limit = queryDto.limit || 20;
      queryBuilder.skip((page - 1) * limit).take(limit);

      return queryBuilder.getManyAndCount();
    } catch (error) {
      this.logger.error(`${error.message}`, error.stack);
      throw error;
    }
  }

  async findOne(userId: string, id: string): Promise<ApiKey> {
    try {
      const apiKey = await this.apiKeyRepository.findOne({
        where: { id, createdBy: userId, deletedAt: null },
      });

      if (!apiKey) {
        throw new NotFoundException('API key not found');
      }

      return apiKey;
    } catch (error) {
      this.logger.error(`${error.message}`, error.stack);
      throw error;
    }
  }

  async update(userId: string, id: string, updateDto: UpdateApiKeyDto): Promise<ApiKey> {
    try {
      const apiKey = await this.findOne(userId, id);
      Object.assign(apiKey, updateDto);
      const updatedApiKey = await this.apiKeyRepository.save(apiKey);
      this.logger.log(`API key updated: ${id}`);
      return updatedApiKey;
    } catch (error) {
      this.logger.error(`${error.message}`, error.stack);
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<void> {
    try {
      const apiKey = await this.findOne(userId, id);
      apiKey.deletedAt = new Date();
      await this.apiKeyRepository.save(apiKey);
      this.logger.log(`API key soft-deleted: ${id}`);
    } catch (error) {
      this.logger.error(`${error.message}`, error.stack);
      throw error;
    }
  }

  async batchOperation(userId: string, operationDto: BatchApiKeyOperationDto): Promise<{ success: number; failed: number }> {
    try {
      let success = 0;
      let failed = 0;

      for (const id of (operationDto as any).ids) {
        try {
          switch (operationDto.operation) {
            case 'activate':
              await this.update(userId, id, { status: 'active' } as any);
              break;
            case 'deactivate':
              await this.update(userId, id, { status: 'inactive' } as any);
              break;
            case 'delete':
              await this.remove(userId, id);
              break;
            case 'regenerate':
              await this.update(userId, id, { lastRotatedAt: new Date() } as any);
              break;
          }
          success++;
        } catch (error) {
          failed++;
          this.logger.warn(`Batch operation failed for ${id}: ${error.message}`);
        }
      }

      this.logger.log(`Batch operation completed: ${success} success, ${failed} failed`);
      return { success, failed };
    } catch (error) {
      this.logger.error(`${error.message}`, error.stack);
      throw error;
    }
  }

  async regenerateSecret(userId: string, id: string): Promise<ApiKey> {
    try {
      const apiKey = await this.findOne(userId, id);
      apiKey.secret = crypto.randomBytes(48).toString('hex');
      apiKey.lastRotatedAt = new Date();
      const updatedApiKey = await this.apiKeyRepository.save(apiKey);
      this.logger.log(`API key secret regenerated: ${id}`);
      return updatedApiKey;
    } catch (error) {
      this.logger.error(`${error.message}`, error.stack);
      throw error;
    }
  }
}
