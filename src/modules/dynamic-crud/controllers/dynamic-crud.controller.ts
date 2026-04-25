// @ts-nocheck

import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Request as ExpressRequest } from 'express';
import { Result } from '../../../common/interfaces/result.interface';
import { Audit } from '../../../common/decorators/audit.decorator';
import { Roles } from '../../../common/decorators/audit.decorator';
import { Permissions } from '../../../common/decorators/audit.decorator';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { DynamicCrudService } from '../services/dynamic-crud.service';
import {
  DynamicQueryDto,
  PaginatedResponseDto,
  CursorPaginatedResponseDto,
} from '../dtos/dynamic-query.dto';

@ApiTags('DynamicCRUD')
@Controller('crud/:entity')
@UseInterceptors(ClassSerializerInterceptor)
@UseGuards(AuthGuard('jwt'), RolesGuard, PermissionsGuard)
export class DynamicCrudController {
  constructor(private readonly dynamicCrudService: DynamicCrudService<any>) {}

  @Get()
  @ApiOperation({
    summary: '鍔ㄦ€佹煡璇�',
    description: '鏍规嵁JSON Schema鍔ㄦ€佹煡璇㈠疄浣撴暟鎹紝鏀寔鍒嗛〉銆佹帓搴忋€佽繃婊�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiQuery({ type: DynamicQueryDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鏌ヨ鎴愬姛',
    type: PaginatedResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: '鏌ヨ鍙傛暟閿欒',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: '鏈巿鏉�',
  })
  @Permissions(['crud:read'])
  @Audit({ action: '鍔ㄦ€佹煡璇�', target: 'entity' })
  async find(
    @Param('entity') entity: string,
    @Query() query: DynamicQueryDto,
  ): Promise<Result<PaginatedResponseDto<any> | CursorPaginatedResponseDto<any>>> {
    const result = await this.dynamicCrudService.find(query, entity);
    return Result.success(result);
  }

  @Get(':id')
  @ApiOperation({
    summary: '鏌ヨ鍗曚釜璁板綍',
    description: '鏍规嵁ID鏌ヨ鍗曚釜瀹炰綋璁板綍',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiParam({ name: 'id', description: '璁板綍ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiQuery({ type: DynamicQueryDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鏌ヨ鎴愬姛',
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: '璁板綍涓嶅瓨鍦�',
  })
  @Permissions(['crud:read'])
  @Audit({ action: '鏌ヨ鍗曚釜璁板綍', target: 'entity' })
  async findOne(
    @Param('entity') entity: string,
    @Param('id') id: string,
    @Query() query: DynamicQueryDto,
  ): Promise<Result<any>> {
    const result = await this.dynamicCrudService.findOne(id, query, entity);
    return Result.success(result);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '鍒涘缓璁板綍',
    description: '鍒涘缓鏂扮殑瀹炰綋璁板綍',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiBody({ type: Object, description: '瀹炰綋鏁版嵁' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '鍒涘缓鎴愬姛',
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: '鏁版嵁楠岃瘉澶辫触',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: '鏁版嵁鍐茬獊锛堝鍞竴绾︽潫锛�',
  })
  @Permissions(['crud:create'])
  @Audit({ action: '鍒涘缓璁板綍', target: 'entity', sensitive: true })
  async create(
    @Param('entity') entity: string,
    @Body() data: any,
    @Request() req: ExpressRequest,
  ): Promise<Result<any>> {
    const user = req.user as any;
    const result = await this.dynamicCrudService.create(data, entity, user?.id);
    return Result.success(result, '鍒涘缓鎴愬姛');
  }

  @Put(':id')
  @ApiOperation({
    summary: '鏇存柊璁板綍',
    description: '瀹屽叏鏇存柊瀹炰綋璁板綍',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiParam({ name: 'id', description: '璁板綍ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiBody({ type: Object, description: '鏇存柊鏁版嵁' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鏇存柊鎴愬姛',
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: '璁板綍涓嶅瓨鍦�',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: '鏁版嵁鍐茬獊',
  })
  @Permissions(['crud:update'])
  @Audit({ action: '鏇存柊璁板綍', target: 'entity', sensitive: true })
  async update(
    @Param('entity') entity: string,
    @Param('id') id: string,
    @Body() data: any,
    @Request() req: ExpressRequest,
  ): Promise<Result<any>> {
    const user = req.user as any;
    const result = await this.dynamicCrudService.update(id, data, entity, user?.id);
    return Result.success(result, '鏇存柊鎴愬姛');
  }

  @Patch(':id')
  @ApiOperation({
    summary: '閮ㄥ垎鏇存柊璁板綍',
    description: '閮ㄥ垎鏇存柊瀹炰綋璁板綍锛堣蒋鍒犻櫎鏍囪锛�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiParam({ name: 'id', description: '璁板綍ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiBody({ type: Object, description: '閮ㄥ垎鏇存柊鏁版嵁' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鏇存柊鎴愬姛',
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: '璁板綍涓嶅瓨鍦�',
  })
  @Permissions(['crud:update'])
  @Audit({ action: '閮ㄥ垎鏇存柊璁板綍', target: 'entity', sensitive: true })
  async patch(
    @Param('entity') entity: string,
    @Param('id') id: string,
    @Body() data: any,
    @Request() req: ExpressRequest,
  ): Promise<Result<any>> {
    const user = req.user as any;
    const result = await this.dynamicCrudService.update(id, data, entity, user?.id);
    return Result.success(result, '鏇存柊鎴愬姛');
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: '鍒犻櫎璁板綍',
    description: '杞垹闄ゅ疄浣撹褰�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiParam({ name: 'id', description: '璁板綍ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: '鍒犻櫎鎴愬姛',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: '璁板綍涓嶅瓨鍦�',
  })
  @Permissions(['crud:delete'])
  @Audit({ action: '鍒犻櫎璁板綍', target: 'entity' })
  async delete(
    @Param('entity') entity: string,
    @Param('id') id: string,
    @Request() req: ExpressRequest,
  ): Promise<Result<void>> {
    const user = req.user as any;
    await this.dynamicCrudService.softDelete(id, entity, user?.id);
    return Result.success(null, '鍒犻櫎鎴愬姛');
  }

  @Post(':id/restore')
  @ApiOperation({
    summary: '鎭㈠璁板綍',
    description: '鎭㈠杞垹闄ょ殑瀹炰綋璁板綍',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiParam({ name: 'id', description: '璁板綍ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鎭㈠鎴愬姛',
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: '璁板綍涓嶅瓨鍦�',
  })
  @Permissions(['crud:restore'])
  @Audit({ action: '鎭㈠璁板綍', target: 'entity' })
  async restore(
    @Param('entity') entity: string,
    @Param('id') id: string,
    @Request() req: ExpressRequest,
  ): Promise<Result<any>> {
    const user = req.user as any;
    const result = await this.dynamicCrudService.restore(id, entity, user?.id);
    return Result.success(result, '鎭㈠鎴愬姛');
  }

  @Post('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '鎵归噺鎿嶄綔',
    description: '鎵归噺鍒涘缓銆佹洿鏂般€佸垹闄ゃ€佹仮澶嶈褰�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiBody({
    type: Array,
    description: '鎵归噺鎿嶄綔鍒楄〃',
    examples: {
      create: {
        value: [
          { type: 'create', data: { name: 'User 1', email: 'user1@example.com' } },
          { type: 'create', data: { name: 'User 2', email: 'user2@example.com' } },
        ],
      },
      update: {
        value: [
          { type: 'update', id: 'id1', data: { status: 'active' } },
          { type: 'update', id: 'id2', data: { status: 'inactive' } },
        ],
      },
      delete: {
        value: [
          { type: 'delete', id: 'id1' },
          { type: 'delete', id: 'id2' },
        ],
      },
      mixed: {
        value: [
          { type: 'create', data: { name: 'New User', email: 'new@example.com' } },
          { type: 'update', id: 'existing-id', data: { status: 'active' } },
          { type: 'delete', id: 'old-id' },
        ],
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鎵归噺鎿嶄綔鎴愬姛',
    type: Array,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: '鎵归噺鎿嶄綔澶辫触',
  })
  @Roles(['admin'])
  @Permissions(['crud:batch'])
  @Audit({ action: '鎵归噺鎿嶄綔', target: 'entity', sensitive: true })
  async batch(
    @Param('entity') entity: string,
    @Body() operations: Array<{
      type: 'create' | 'update' | 'delete' | 'restore';
      id?: string;
      data?: any;
    }>,
    @Request() req: ExpressRequest,
  ): Promise<Result<Array<any | void>>> {
    const user = req.user as any;
    const results = await this.dynamicCrudService.batch(operations, entity, user?.id);
    return Result.success(results, '鎵归噺鎿嶄綔鎴愬姛');
  }

  @Get('stats')
  @ApiOperation({
    summary: '鑾峰彇缁熻淇℃伅',
    description: '鑾峰彇瀹炰綋鐨勭粺璁′俊鎭紙鎬绘暟銆佹椿璺冩暟銆佸垹闄ゆ暟绛夛級',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
    type: Object,
  })
  @Permissions(['crud:read'])
  @Audit({ action: '鑾峰彇缁熻淇℃伅', target: 'entity' })
  async getStatistics(
    @Param('entity') entity: string,
  ): Promise<Result<any>> {
    const stats = await this.dynamicCrudService.getStatistics(entity);
    return Result.success(stats);
  }

  @Get('schema/:entity')
  @ApiOperation({
    summary: '鑾峰彇瀹炰綋Schema',
    description: '鑾峰彇瀹炰綋鐨凧SON Schema瀹氫箟',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '鑾峰彇鎴愬姛',
    type: Object,
  })
  @Permissions(['crud:read'])
  @Audit({ action: '鑾峰彇瀹炰綋Schema', target: 'entity' })
  async getSchema(
    @Param('entity') entity: string,
  ): Promise<Result<any>> {
    const schema = {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string', minLength: 1, maxLength: 100 },
        email: { type: 'string', format: 'email' },
        status: { type: 'string', enum: ['active', 'inactive', 'pending'] },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
        deletedAt: { type: 'string', format: 'date-time', nullable: true },
      },
      required: ['name', 'email'],
    };

    return Result.success(schema);
  }

  @Post('validate/:entity')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '楠岃瘉瀹炰綋鏁版嵁',
    description: '鏍规嵁瀹炰綋Schema楠岃瘉鏁版嵁',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'entity', description: '瀹炰綋鍚嶇О', example: 'users' })
  @ApiBody({ type: Object, description: '寰呴獙璇佺殑鏁版嵁' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '楠岃瘉缁撴灉',
    type: Object,
  })
  @Permissions(['crud:read'])
  @Audit({ action: '楠岃瘉瀹炰綋鏁版嵁', target: 'entity' })
  async validate(
    @Param('entity') entity: string,
    @Body() data: any,
  ): Promise<Result<any>> {
    const errors = [];
    
    if (!data.name) {
      errors.push({ field: 'name', message: '鍚嶇О涓嶈兘涓虹┖' });
    }
    
    if (!data.email) {
      errors.push({ field: 'email', message: '閭涓嶈兘涓虹┖' });
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push({ field: 'email', message: '閭鏍煎紡涓嶆纭�' });
    }

    const isValid = errors.length === 0;
    
    return Result.success({
      isValid,
      errors: isValid ? undefined : errors,
    });
  }
}