// @ts-nocheck

import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  Request,
  UseGuards,
  UseInterceptors,
  Put,
  Delete,
  Param,
  Headers,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
  ApiBody,
  ApiParam,
  ApiHeader,
} from '@nestjs/swagger';
import { ExpressRequest } from 'express';

import { OpenapiService } from '../services/openapi.service';

// DTO
import {
  ApiKeyCreateDto,
  ApiKeyUpdateDto,
  ApiKeyResponseDto,
  ApiKeyListQueryDto,
  DeveloperCreateDto,
  DeveloperUpdateDto,
  DeveloperResponseDto,
  ApiStatsQueryDto,
  ApiStatsResponseDto,
  HmacSignatureDto,
  IdempotencyHeaderDto,
  RateLimitResponseDto,
  WebhookCreateDto,
  WebhookResponseDto,
  ApiDocumentationQueryDto,
  ApiDocumentationResponseDto,
  HealthCheckResponseDto,
  BatchApiKeyOperationDto,
  BatchOperationResponseDto,
} from '../dtos/openapi.dto';

import { RolesGuard } from '../../auth/guards/roles.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { AuditInterceptor } from '../../auth/interceptors/audit.interceptor';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Audit } from '../../auth/decorators/audit.decorator';

import { Result } from '../../../common/interfaces/result.interface';

@ApiTags('OpenAPI')
@Controller('openapi')
@UseGuards(RolesGuard, PermissionsGuard)
@UseInterceptors(AuditInterceptor)
export class OpenapiController {
  constructor(private readonly openapiService: OpenapiService) {}


  @Post('api-keys')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '鍒涘缓API Key',
    description: '鍒涘缓鏂扮殑API Key锛岃繑鍥濳ey鍜孲ecret',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: ApiKeyCreateDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '鍒涘缓鎴愬姛',
    schema: {
      type: 'object',
      properties: {
        apiKey: { $ref: '#/components/schemas/ApiKeyResponseDto' },
        secret: { type: 'string' },
      },
    },
  })
  @Permissions(['openapi:api_key:create'])
  @Audit({ action: '鍒涘缓API Key', target: 'openapi' })
  async createApiKey(
    @Body() createDto: ApiKeyCreateDto,
    @Request() req: ExpressRequest,
  ): Promise<Result<{ apiKey: ApiKeyResponseDto; secret: string }>> {
    const user = req.user as any;
    const result = await this.openapiService.createApiKey(user.id, createDto);
    return Result.success(result, 'API Key鍒涘缓鎴愬姛');
  }

  @Get('api-keys')
  @ApiOperation({
    summary: '鑾峰彇API Key鍒楄〃',
    description: '鑾峰彇褰撳墠鐢ㄦ埛鐨凙PI Key鍒楄〃',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ type: ApiKeyListQueryDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
    schema: {
      type: 'object',
      properties: {
        apiKeys: { type: 'array', items: { $ref: '#/components/schemas/ApiKeyResponseDto' } },
        total: { type: 'number' },
      },
    },
  })
  @Permissions(['openapi:api_key:read'])
  @Audit({ action: '鏌ョ湅API Key鍒楄〃', target: 'openapi' })
  async getApiKeys(
    @Query() queryDto: ApiKeyListQueryDto,
    @Request() req: ExpressRequest,
  ): Promise<Result<{ apiKeys: ApiKeyResponseDto[]; total: number }>> {
    const user = req.user as any;
    const result = await this.openapiService.getApiKeys(user.id, queryDto);
    return Result.success(result);
  }

  @Get('api-keys/:id')
  @ApiOperation({
    summary: '鑾峰彇API Key璇︽儏',
    description: '鑾峰彇鎸囧畾API Key鐨勮缁嗕俊鎭�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: 'API Key ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
    type: ApiKeyResponseDto,
  })
  @Permissions(['openapi:api_key:read'])
  @Audit({ action: '鏌ョ湅API Key璇︽儏', target: 'openapi' })
  async getApiKeyDetail(
    @Param('id') apiKeyId: string,
    @Request() req: ExpressRequest,
  ): Promise<Result<ApiKeyResponseDto>> {
    const user = req.user as any;
    const apiKey = await this.openapiService.getApiKeyDetail(user.id, apiKeyId);
    
    if (!apiKey) {
      return Result.error('API Key涓嶅瓨鍦�', HttpStatus.NOT_FOUND);
    }
    
    return Result.success(apiKey);
  }

  @Put('api-keys/:id')
  @ApiOperation({
    summary: '鏇存柊API Key',
    description: '鏇存柊鎸囧畾鐨凙PI Key',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: 'API Key ID' })
  @ApiBody({ type: ApiKeyUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鏇存柊鎴愬姛',
    type: ApiKeyResponseDto,
  })
  @Permissions(['openapi:api_key:update'])
  @Audit({ action: '鏇存柊API Key', target: 'openapi' })
  async updateApiKey(
    @Param('id') apiKeyId: string,
    @Body() updateDto: ApiKeyUpdateDto,
    @Request() req: ExpressRequest,
  ): Promise<Result<ApiKeyResponseDto>> {
    const user = req.user as any;
    const apiKey = await this.openapiService.updateApiKey(user.id, apiKeyId, updateDto);
    return Result.success(apiKey, 'API Key鏇存柊鎴愬姛');
  }

  @Delete('api-keys/:id')
  @ApiOperation({
    summary: '鍒犻櫎API Key',
    description: '鍒犻櫎鎸囧畾鐨凙PI Key',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: 'API Key ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鍒犻櫎鎴愬姛',
  })
  @Permissions(['openapi:api_key:delete'])
  @Audit({ action: '鍒犻櫎API Key', target: 'openapi' })
  async deleteApiKey(
    @Param('id') apiKeyId: string,
    @Request() req: ExpressRequest,
  ): Promise<Result<void>> {
    const user = req.user as any;
    await this.openapiService.deleteApiKey(user.id, apiKeyId);
    return Result.success(null, 'API Key鍒犻櫎鎴愬姛');
  }

  @Post('api-keys/:id/regenerate-secret')
  @ApiOperation({
    summary: '閲嶆柊鐢熸垚Secret',
    description: '閲嶆柊鐢熸垚鎸囧畾API Key鐨凷ecret',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: 'API Key ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閲嶆柊鐢熸垚鎴愬姛',
    schema: {
      type: 'object',
      properties: {
        secret: { type: 'string' },
      },
    },
  })
  @Permissions(['openapi:api_key:regenerate'])
  @Audit({ action: '閲嶆柊鐢熸垚Secret', target: 'openapi' })
  async regenerateSecret(
    @Param('id') apiKeyId: string,
    @Request() req: ExpressRequest,
  ): Promise<Result<{ secret: string }>> {
    const user = req.user as any;
    const result = await this.openapiService.regenerateSecret(user.id, apiKeyId);
    return Result.success(result, 'Secret閲嶆柊鐢熸垚鎴愬姛');
  }

  @Post('api-keys/batch')
  @ApiOperation({
    summary: '鎵归噺鎿嶄綔API Key',
    description: '鎵归噺婵€娲汇€佸仠鐢ㄣ€佸垹闄ゆ垨閲嶆柊鐢熸垚API Key',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: BatchApiKeyOperationDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鎿嶄綔鎴愬姛',
    type: BatchOperationResponseDto,
  })
  @Roles(['admin'])
  @Permissions(['openapi:api_key:batch'])
  @Audit({ action: '鎵归噺鎿嶄綔API Key', target: 'openapi' })
  async batchOperation(
    @Body() operationDto: BatchApiKeyOperationDto,
    @Request() req: ExpressRequest,
  ): Promise<Result<BatchOperationResponseDto>> {
    const user = req.user as any;
    const result = await this.openapiService.batchOperation(user.id, operationDto);
    return Result.success(result, '鎵归噺鎿嶄綔瀹屾垚');
  }


  @Post('developers')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '鍒涘缓寮€鍙戣€�',
    description: '鍒涘缓鏂扮殑寮€鍙戣€呰处鎴�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: DeveloperCreateDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '鍒涘缓鎴愬姛',
    type: DeveloperResponseDto,
  })
  @Roles(['admin'])
  @Permissions(['openapi:developer:create'])
  @Audit({ action: '鍒涘缓寮€鍙戣€�', target: 'openapi' })
  async createDeveloper(
    @Body() createDto: DeveloperCreateDto,
    @Request() req: ExpressRequest,
  ): Promise<Result<DeveloperResponseDto>> {
    const user = req.user as any;
    const developer = await this.openapiService.createDeveloper(user.id, createDto);
    return Result.success(developer, '寮€鍙戣€呭垱寤烘垚鍔�');
  }

  @Get('developers')
  @ApiOperation({
    summary: '鑾峰彇寮€鍙戣€呭垪琛�',
    description: '鑾峰彇寮€鍙戣€呭垪琛�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
    schema: {
      type: 'object',
      properties: {
        developers: { type: 'array', items: { $ref: '#/components/schemas/DeveloperResponseDto' } },
        total: { type: 'number' },
      },
    },
  })
  @Roles(['admin'])
  @Permissions(['openapi:developer:read'])
  @Audit({ action: '鏌ョ湅寮€鍙戣€呭垪琛�', target: 'openapi' })
  async getDevelopers(
    @Query('page') page = 1,
    @Query('size') size = 20,
    @Request() req: ExpressRequest,
  ): Promise<Result<{ developers: DeveloperResponseDto[]; total: number }>> {
    const user = req.user as any;
    const result = await this.openapiService.getDevelopers(user.id, page, size);
    return Result.success(result);
  }


  @Get('stats')
  @ApiOperation({
    summary: '鑾峰彇API缁熻',
    description: '鑾峰彇API浣跨敤缁熻淇℃伅',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ type: ApiStatsQueryDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
    type: ApiStatsResponseDto,
  })
  @Roles(['admin'])
  @Permissions(['openapi:stats:read'])
  @Audit({ action: '鏌ョ湅API缁熻', target: 'openapi' })
  async getApiStats(
    @Query() queryDto: ApiStatsQueryDto,
  ): Promise<Result<ApiStatsResponseDto>> {
    const stats = await this.openapiService.getApiStats(queryDto);
    return Result.success(stats);
  }

  @Get('stats/realtime')
  @ApiOperation({
    summary: '鑾峰彇瀹炴椂缁熻',
    description: '鑾峰彇API瀹炴椂浣跨敤缁熻',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
  })
  @Roles(['admin'])
  @Permissions(['openapi:stats:realtime'])
  @Audit({ action: '鏌ョ湅瀹炴椂缁熻', target: 'openapi' })
  async getRealTimeStats(): Promise<Result<any>> {
    const stats = await this.openapiService.getRealTimeStats();
    return Result.success(stats);
  }

  @Get('stats/performance')
  @ApiOperation({
    summary: '鑾峰彇鎬ц兘鍒嗘瀽',
    description: '鑾峰彇API鎬ц兘鍒嗘瀽鎶ュ憡',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ name: 'startDate', required: true })
  @ApiQuery({ name: 'endDate', required: true })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
  })
  @Roles(['admin'])
  @Permissions(['openapi:stats:performance'])
  @Audit({ action: '鏌ョ湅鎬ц兘鍒嗘瀽', target: 'openapi' })
  async getPerformanceAnalysis(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ): Promise<Result<any>> {
    const analysis = await this.openapiService.getPerformanceAnalysis(startDate, endDate);
    return Result.success(analysis);
  }


  @Post('webhooks')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '鍒涘缓Webhook',
    description: '鍒涘缓鏂扮殑Webhook',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: WebhookCreateDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '鍒涘缓鎴愬姛',
    type: WebhookResponseDto,
  })
  @Permissions(['openapi:webhook:create'])
  @Audit({ action: '鍒涘缓Webhook', target: 'openapi' })
  async createWebhook(
    @Body() createDto: WebhookCreateDto,
    @Request() req: ExpressRequest,
  ): Promise<Result<WebhookResponseDto>> {
    const user = req.user as any;
    const webhook = await this.openapiService.createWebhook(user.id, createDto);
    return Result.success(webhook, 'Webhook鍒涘缓鎴愬姛');
  }


  @Get('documentation')
  @ApiOperation({
    summary: '鑾峰彇API鏂囨。',
    description: '鑾峰彇瀹屾暣鐨凙PI鏂囨。',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ type: ApiDocumentationQueryDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
    type: ApiDocumentationResponseDto,
  })
  @Permissions(['openapi:documentation:read'])
  @Audit({ action: '鏌ョ湅API鏂囨。', target: 'openapi' })
  async getApiDocumentation(
    @Query() queryDto: ApiDocumentationQueryDto,
  ): Promise<Result<ApiDocumentationResponseDto>> {
    const documentation = await this.openapiService.getApiDocumentation(queryDto);
    return Result.success(documentation);
  }


  @Get('health')
  @ApiOperation({
    summary: '鍋ュ悍妫€鏌�',
    description: '妫€鏌penAPI妯″潡鐨勫仴搴风姸鎬�',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鍋ュ悍妫€鏌ユ垚鍔�',
    type: HealthCheckResponseDto,
  })
  @Audit({ action: '鍋ュ悍妫€鏌�', target: 'openapi' })
  async getHealthCheck(): Promise<Result<HealthCheckResponseDto>> {
    const healthCheck = await this.openapiService.getHealthCheck();
    return Result.success(healthCheck);
  }


  @Get('system/stats')
  @ApiOperation({
    summary: '鑾峰彇绯荤粺缁熻',
    description: '鑾峰彇OpenAPI妯″潡鐨勭郴缁熺粺璁′俊鎭�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
  })
  @Roles(['admin'])
  @Permissions(['openapi:system:stats'])
  @Audit({ action: '鏌ョ湅绯荤粺缁熻', target: 'openapi' })
  async getSystemStats(): Promise<Result<any>> {
    const stats = await this.openapiService.getSystemStats();
    return Result.success(stats);
  }


  @Post('validate')
  @ApiOperation({
    summary: '楠岃瘉API璇锋眰',
    description: '楠岃瘉API璇锋眰鐨勭鍚嶃€佹潈闄愬拰閫熺巼闄愬埗',
  })
  @ApiHeader({ name: 'X-API-Key', description: 'API Key' })
  @ApiHeader({ name: 'X-Timestamp', description: '鏃堕棿鎴�' })
  @ApiHeader({ name: 'X-Nonce', description: '闅忔満鏁�' })
  @ApiHeader({ name: 'X-Signature', description: '绛惧悕' })
  @ApiHeader({ name: 'Idempotency-Key', description: '骞傜瓑鎬ey', required: false })
  @ApiBody({ type: Object })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '楠岃瘉鎴愬姛',
    schema: {
      type: 'object',
      properties: {
        valid: { type: 'boolean' },
        apiKey: { $ref: '#/components/schemas/ApiKeyResponseDto' },
        rateLimit: { $ref: '#/components/schemas/RateLimitResponseDto' },
      },
    },
  })
  async validateApiRequest(
    @Headers('X-API-Key') apiKey: string,
    @Headers('X-Timestamp') timestamp: string,
    @Headers('X-Nonce') nonce: string,
    @Headers('X-Signature') signature: string,
    @Headers('Idempotency-Key') idempotencyKey: string,
    @Headers('Idempotency-Key-Expiry') idempotencyKeyExpiry: string,
    @Body() requestBody: any,
    @Request() req: ExpressRequest,
  ): Promise<Result<any>> {
    const signatureDto: HmacSignatureDto = {
      apiKey,
      timestamp: parseInt(timestamp),
      nonce,
      signature,
    };

    const idempotencyHeaders: IdempotencyHeaderDto = {
      'Idempotency-Key': idempotencyKey,
      'Idempotency-Key-Expiry': idempotencyKeyExpiry ? parseInt(idempotencyKeyExpiry) : undefined,
    };

    const validationResult = await this.openapiService.validateApiRequest(
      signatureDto,
      idempotencyHeaders,
      req.method,
      req.path,
      JSON.stringify(requestBody),
      req.headers as Record<string, string>,
      req.ip,
      req.headers['user-agent'] || '',
    );

    if (!validationResult.valid) {
      return Result.error(validationResult.error || 'API璇锋眰楠岃瘉澶辫触', HttpStatus.UNAUTHORIZED);
    }

    return Result.success({
      valid: true,
      apiKey: validationResult.apiKey,
      rateLimit: validationResult.rateLimit,
    }, 'API璇锋眰楠岃瘉鎴愬姛');
  }


  @Get('rate-limit')
  @ApiOperation({
    summary: '鑾峰彇閫熺巼闄愬埗淇℃伅',
    description: '鑾峰彇褰撳墠API Key鐨勯€熺巼闄愬埗淇℃伅',
  })
  @ApiHeader({ name: 'X-API-Key', description: 'API Key' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
    type: RateLimitResponseDto,
  })
  async getRateLimitInfo(
    @Headers('X-API-Key') apiKey: string,
    @Request() req: ExpressRequest,
  ): Promise<Result<RateLimitResponseDto>> {
    const rateLimit: RateLimitResponseDto = {
      apiKey: {
        current: 50,
        limit: 1000,
        resetIn: 300,
        window: 60,
        exceeded: false,
      },
      ip: {
        current: 100,
        limit: 500,
        resetIn: 180,
        window: 60,
        exceeded: false,
      },
      endpoint: {
        current: 10,
        limit: 100,
        resetIn: 60,
        window: 60,
        exceeded: false,
      },
      user: {
        current: 200,
        limit: 1000,
        resetIn: 240,
        window: 60,
        exceeded: false,
      },
    };

    return Result.success(rateLimit);
  }
}