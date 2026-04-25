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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { Request } from "express";

import { ExportService } from '../services/export.service';
import { MaterializedViewService } from '../services/materialized-view.service';
import { DashboardService } from '../services/dashboard.service';

// DTO
import {
  ExportRequestDto,
  ExportTaskResponseDto,
  MaterializedViewCreateDto,
  MaterializedViewResponseDto,
  MaterializedViewQueryDto,
  MaterializedViewUpdateDto,
  DashboardStatsRequestDto,
  DashboardStatsResponseDto,
  RealTimeMetricsDto,
  RealTimeMetricsResponseDto,
  DashboardWidgetCreateDto,
  DashboardWidgetResponseDto,
  DashboardWidgetUpdateDto,
} from '../dtos/dashboard.dto';

import { RolesGuard } from '../../auth/guards/roles.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { AuditInterceptor } from '../../auth/interceptors/audit.interceptor';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Audit } from '../../auth/decorators/audit.decorator';

import { Result } from '../../../common/interfaces/result.interface';

@ApiTags('Dashboard')
@Controller('dashboard')
@UseGuards(RolesGuard, PermissionsGuard)
@UseInterceptors(AuditInterceptor)
export class DashboardController {
  constructor(
    private readonly exportService: ExportService,
    private readonly materializedViewService: MaterializedViewService,
    private readonly dashboardService: DashboardService,
  ) {}


  @Post('export')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: '閸掓稑缂撶€电厧鍤禒璇插',
    description: '閸掓稑缂撻弫鐗堝祦鐎电厧鍤禒璇插閿涘本鏁幐浣哥磽濮濄儱顦╅悶?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: ExportRequestDto })
  @ApiResponse({
    status: HttpStatus.ACCEPTED,
    description: '娴犺濮熷鍙夊复閸�?',
    type: ExportTaskResponseDto,
  })
  @Permissions(['dashboard:export:create'])
  @Audit({ action: '閸掓稑缂撶€电厧鍤禒璇插', target: 'dashboard' })
  async createExportTask(
    @Body() exportRequest: ExportRequestDto,
    @Request() req: Request,
  ): Promise<Result<ExportTaskResponseDto>> {
    const user = req.user as any;
    const task = await this.exportService.createExportTask(exportRequest, user.id);
    return Result.success(task, '鐎电厧鍤禒璇插瀹告彃鍨卞?');
  }

  @Get('export/tasks')
  @ApiOperation({
    summary: '閼惧嘲褰囩€电厧鍤禒璇插閸掓銆�',
    description: '閼惧嘲褰囪ぐ鎾冲閻€劍鍩涢惃鍕嚤閸戣桨鎹㈤崝鈥冲灙鐞�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
    type: [ExportTaskResponseDto],
  })
  @Permissions(['dashboard:export:read'])
  @Audit({ action: '閺屻儳婀呯€电厧鍤禒璇插閸掓銆�', target: 'dashboard' })
  async getExportTasks(
    @Query('status') status?: string,
    @Query('page') page = 1,
    @Query('size') size = 20,
    @Request() req: Request,
  ): Promise<Result<ExportTaskResponseDto[]>> {
    const user = req.user as any;
    const tasks = await this.exportService.getExportTasks(user.id, status, page, size);
    return Result.success(tasks);
  }

  @Get('export/tasks/:id')
  @ApiOperation({
    summary: '閼惧嘲褰囩€电厧鍤禒璇插鐠囷附鍎�',
    description: '閼惧嘲褰囬幐鍥х暰鐎电厧鍤禒璇插閻ㄥ嫯顕涚紒鍡曚繆閹�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '娴犺濮烮D' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
    type: ExportTaskResponseDto,
  })
  @Permissions(['dashboard:export:read'])
  @Audit({ action: '閺屻儳婀呯€电厧鍤禒璇插鐠囷附鍎�', target: 'dashboard' })
  async getExportTask(
    @Param('id') taskId: string,
    @Request() req: Request,
  ): Promise<Result<ExportTaskResponseDto>> {
    const user = req.user as any;
    const task = await this.exportService.getExportTask(taskId, user.id);
    return Result.success(task);
  }

  @Post('export/tasks/:id/cancel')
  @ApiOperation({
    summary: '閸欐牗绉风€电厧鍤禒璇插',
    description: '閸欐牗绉烽幐鍥х暰閻ㄥ嫬顕遍崙杞版崲閸�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '娴犺濮烮D' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閸欐牗绉烽幋鎰',
  })
  @Permissions(['dashboard:export:cancel'])
  @Audit({ action: '閸欐牗绉风€电厧鍤禒璇插', target: 'dashboard' })
  async cancelExportTask(
    @Param('id') taskId: string,
    @Request() req: Request,
  ): Promise<Result<void>> {
    const user = req.user as any;
    await this.exportService.cancelExportTask(taskId, user.id);
    return Result.success(null, '鐎电厧鍤禒璇插瀹告彃褰囧☉?');
  }

  @Get('export/tasks/:id/download')
  @ApiOperation({
    summary: '娑撳娴囩€电厧鍤弬鍥︽',
    description: '娑撳娴囧鎻掔暚閹存劗娈戠€电厧鍤弬鍥︽',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '娴犺濮烮D' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '娑撳娴囬幋鎰',
    type: String,
  })
  @Permissions(['dashboard:export:download'])
  @Audit({ action: '娑撳娴囩€电厧鍤弬鍥︽', target: 'dashboard' })
  async downloadExportFile(
    @Param('id') taskId: string,
    @Request() req: Request,
  ): Promise<Result<string>> {
    const user = req.user as any;
    const downloadUrl = await this.exportService.getDownloadUrlInternal(taskId, user.id);
    return Result.success(downloadUrl, '娑撳娴囬柧鐐复瀹歌尙鏁撻幋?');
  }


  @Post('materialized-views')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '閸掓稑缂撻悧鈺佸鐟欏棗娴�',
    description: '閸掓稑缂撻弬鎵畱閻椻晛瀵茬憴鍡楁禈',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: MaterializedViewCreateDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '閸掓稑缂撻幋鎰',
    type: MaterializedViewResponseDto,
  })
  @Roles(['admin'])
  @Permissions(['dashboard:materialized_view:create'])
  @Audit({ action: '閸掓稑缂撻悧鈺佸鐟欏棗娴�', target: 'dashboard' })
  async createMaterializedView(
    @Body() viewDto: MaterializedViewCreateDto,
  ): Promise<Result<MaterializedViewResponseDto>> {
    const view = await this.materializedViewService.create(viewDto);
    return Result.success(view, '閻椻晛瀵茬憴鍡楁禈閸掓稑缂撻幋鎰');
  }

  @Get('materialized-views')
  @ApiOperation({
    summary: '閼惧嘲褰囬悧鈺佸鐟欏棗娴橀崚妤勩€�',
    description: '閼惧嘲褰囬幍鈧張澶屽⒖閸栨牞顫嬮崶鍓ф畱閸掓銆�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ type: MaterializedViewQueryDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
    type: [MaterializedViewResponseDto],
  })
  @Permissions(['dashboard:materialized_view:read'])
  @Audit({ action: '閺屻儳婀呴悧鈺佸鐟欏棗娴橀崚妤勩€�', target: 'dashboard' })
  async getMaterializedViews(
    @Query() queryDto: MaterializedViewQueryDto,
  ): Promise<Result<MaterializedViewResponseDto[]>> {
    const views = await this.materializedViewService.findAll(queryDto);
    return Result.success(views);
  }

  @Get('materialized-views/:id')
  @ApiOperation({
    summary: '閼惧嘲褰囬悧鈺佸鐟欏棗娴樼拠锔藉剰',
    description: '閼惧嘲褰囬幐鍥х暰閻椻晛瀵茬憴鍡楁禈閻ㄥ嫯顕涚紒鍡曚繆閹�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '鐟欏棗娴業D' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
    type: MaterializedViewResponseDto,
  })
  @Permissions(['dashboard:materialized_view:read'])
  @Audit({ action: '閺屻儳婀呴悧鈺佸鐟欏棗娴樼拠锔藉剰', target: 'dashboard' })
  async getMaterializedView(
    @Param('id') viewId: string,
  ): Promise<Result<MaterializedViewResponseDto>> {
    const view = await this.materializedViewService.findOne(viewId);
    return Result.success(view);
  }

  @Put('materialized-views/:id')
  @ApiOperation({
    summary: '閺囧瓨鏌婇悧鈺佸鐟欏棗娴�',
    description: '閺囧瓨鏌婇幐鍥х暰閻ㄥ嫮澧块崠鏍潒閸�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '鐟欏棗娴業D' })
  @ApiBody({ type: MaterializedViewUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閺囧瓨鏌婇幋鎰',
    type: MaterializedViewResponseDto,
  })
  @Roles(['admin'])
  @Permissions(['dashboard:materialized_view:update'])
  @Audit({ action: '閺囧瓨鏌婇悧鈺佸鐟欏棗娴�', target: 'dashboard' })
  async updateMaterializedView(
    @Param('id') viewId: string,
    @Body() viewDto: MaterializedViewUpdateDto,
  ): Promise<Result<MaterializedViewResponseDto>> {
    const view = await this.materializedViewService.update(viewId, viewDto);
    return Result.success(view, '閻椻晛瀵茬憴鍡楁禈閺囧瓨鏌婇幋鎰');
  }

  @Delete('materialized-views/:id')
  @ApiOperation({
    summary: '閸掔娀娅庨悧鈺佸鐟欏棗娴�',
    description: '閸掔娀娅庨幐鍥х暰閻ㄥ嫮澧块崠鏍潒閸�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '鐟欏棗娴業D' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閸掔娀娅庨幋鎰',
  })
  @Roles(['admin'])
  @Permissions(['dashboard:materialized_view:delete'])
  @Audit({ action: '閸掔娀娅庨悧鈺佸鐟欏棗娴�', target: 'dashboard' })
  async deleteMaterializedView(
    @Param('id') viewId: string,
  ): Promise<Result<void>> {
    await this.materializedViewService.delete(viewId);
    return Result.success(null, '閻椻晛瀵茬憴鍡楁禈閸掔娀娅庨幋鎰');
  }

  @Post('materialized-views/:id/refresh')
  @ApiOperation({
    summary: '閸掗攱鏌婇悧鈺佸鐟欏棗娴�',
    description: '閸掗攱鏌婇幐鍥х暰閻ㄥ嫮澧块崠鏍潒閸ョ偓鏆熼幑?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '鐟欏棗娴業D' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閸掗攱鏌婇幋鎰',
    type: MaterializedViewResponseDto,
  })
  @Roles(['admin'])
  @Permissions(['dashboard:materialized_view:refresh'])
  @Audit({ action: '閸掗攱鏌婇悧鈺佸鐟欏棗娴�', target: 'dashboard' })
  async refreshMaterializedView(
    @Param('id') viewId: string,
  ): Promise<Result<MaterializedViewResponseDto>> {
    const view = await this.materializedViewService.refresh(viewId);
    return Result.success(view, '閻椻晛瀵茬憴鍡楁禈閸掗攱鏌婇幋鎰');
  }

  @Get('materialized-views/:id/data')
  @ApiOperation({
    summary: '閺屻儴顕楅悧鈺佸鐟欏棗娴橀弫鐗堝祦',
    description: '閺屻儴顕楅幐鍥х暰閻椻晛瀵茬憴鍡楁禈閻ㄥ嫭鏆熼幑?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '鐟欏棗娴業D' })
  @ApiQuery({ type: MaterializedViewQueryDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閺屻儴顕楅幋鎰',
  })
  @Permissions(['dashboard:materialized_view:query'])
  @Audit({ action: '閺屻儴顕楅悧鈺佸鐟欏棗娴橀弫鐗堝祦', target: 'dashboard' })
  async queryMaterializedView(
    @Param('id') viewId: string,
    @Query() queryDto: MaterializedViewQueryDto,
  ): Promise<Result<any>> {
    const data = await this.materializedViewService.query(viewId, queryDto);
    return Result.success(data);
  }

  @Get('materialized-views/stats')
  @ApiOperation({
    summary: '閼惧嘲褰囬悧鈺佸鐟欏棗娴樼紒鐔活吀',
    description: '閼惧嘲褰囬幍鈧張澶屽⒖閸栨牞顫嬮崶鍓ф畱缂佺喕顓告穱鈩冧紖',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
  })
  @Permissions(['dashboard:materialized_view:read'])
  @Audit({ action: '閺屻儳婀呴悧鈺佸鐟欏棗娴樼紒鐔活吀', target: 'dashboard' })
  async getMaterializedViewStats(): Promise<Result<any>> {
    const stats = await this.materializedViewService.findAlltatistics();
    return Result.success(stats);
  }


  @Get('stats')
  @ApiOperation({
    summary: '閼惧嘲褰囬弫鐗堝祦缂佺喕顓�',
    description: '閼惧嘲褰囩化鑽ょ埠閺佺増宓侀惃鍕埠鐠佲€蹭繆閹垽绱濋弨顖涘瘮閺冨爼妫块懠鍐ㄦ纯閵嗕胶娣惔锕€鎷伴幐鍥ㄧ垼',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ type: DashboardStatsRequestDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
    type: DashboardStatsResponseDto,
  })
  @Permissions(['dashboard:stats'])
  @Audit({ action: '閺屻儳婀呴弫鐗堝祦缂佺喕顓�', target: 'dashboard' })
  async getDashboardStats(
    @Query() statsRequest: DashboardStatsRequestDto,
  ): Promise<Result<DashboardStatsResponseDto>> {
    const stats = await this.dashboardService.getDashboardStats(statsRequest);
    return Result.success(stats);
  }

  @Get('metrics/realtime')
  @ApiOperation({
    summary: '閼惧嘲褰囩€圭偞妞傞幐鍥ㄧ垼',
    description: '閼惧嘲褰囩化鑽ょ埠閻ㄥ嫬鐤勯弮鍓佹磧閹貉勫瘹閺�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiQuery({ type: RealTimeMetricsDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
    type: RealTimeMetricsResponseDto,
  })
  @Permissions(['dashboard:metrics'])
  @Audit({ action: '閺屻儳婀呯€圭偞妞傞幐鍥ㄧ垼', target: 'dashboard' })
  async getRealTimeMetrics(
    @Query() metricsDto: RealTimeMetricsDto,
  ): Promise<Result<RealTimeMetricsResponseDto>> {
    const metrics = await this.dashboardService.getRealTimeMetrics(metricsDto);
    return Result.success(metrics);
  }

  @Post('widgets')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '閸掓稑缂撻惇瀣緲缂佸嫪娆�',
    description: '閸掓稑缂撻弫鐗堝祦閻婢橀惃鍕讲鐟欏棗瀵茬紒鍕',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: DashboardWidgetCreateDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '閸掓稑缂撻幋鎰',
    type: DashboardWidgetResponseDto,
  })
  @Permissions(['dashboard:widget:create'])
  @Audit({ action: '閸掓稑缂撻惇瀣緲缂佸嫪娆�', target: 'dashboard' })
  async createWidget(
    @Body() widgetDto: DashboardWidgetCreateDto,
    @Request() req: Request,
  ): Promise<Result<DashboardWidgetResponseDto>> {
    const user = req.user as any;
    const widget = await this.dashboardService.createWidget(widgetDto, user.id);
    return Result.success(widget, '閻婢樼紒鍕閸掓稑缂撻幋鎰');
  }

  @Get('widgets')
  @ApiOperation({
    summary: '閼惧嘲褰囬惇瀣緲缂佸嫪娆㈤崚妤勩€�',
    description: '閼惧嘲褰囪ぐ鎾冲閻€劍鍩涢惃鍕箙閺夎法绮嶆禒璺哄灙鐞�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
    type: [DashboardWidgetResponseDto],
  })
  @Permissions(['dashboard:widget:read'])
  @Audit({ action: '閺屻儳婀呴惇瀣緲缂佸嫪娆㈤崚妤勩€�', target: 'dashboard' })
  async getWidgets(@Request() req: Request): Promise<Result<DashboardWidgetResponseDto[]>> {
    const user = req.user as any;
    const widgets = await this.dashboardService.getUserWidgets(user.id);
    return Result.success(widgets);
  }

  @Put('widgets/:id')
  @ApiOperation({
    summary: '閺囧瓨鏌婇惇瀣緲缂佸嫪娆�',
    description: '閺囧瓨鏌婇幐鍥х暰閻ㄥ嫮婀呴弶璺ㄧ矋娴�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '缂佸嫪娆D' })
  @ApiBody({ type: DashboardWidgetUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閺囧瓨鏌婇幋鎰',
    type: DashboardWidgetResponseDto,
  })
  @Permissions(['dashboard:widget:update'])
  @Audit({ action: '閺囧瓨鏌婇惇瀣緲缂佸嫪娆�', target: 'dashboard' })
  async updateWidget(
    @Param('id') widgetId: string,
    @Body() widgetDto: DashboardWidgetUpdateDto,
    @Request() req: Request,
  ): Promise<Result<DashboardWidgetResponseDto>> {
    const user = req.user as any;
    const widget = await this.dashboardService.updateWidget(widgetId, user.id, widgetDto);
    return Result.success(widget, '閻婢樼紒鍕閺囧瓨鏌婇幋鎰');
  }

  @Delete('widgets/:id')
  @ApiOperation({
    summary: '閸掔娀娅庨惇瀣緲缂佸嫪娆�',
    description: '閸掔娀娅庨幐鍥х暰閻ㄥ嫮婀呴弶璺ㄧ矋娴�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '缂佸嫪娆D' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閸掔娀娅庨幋鎰',
  })
  @Permissions(['dashboard:widget:delete'])
  @Audit({ action: '閸掔娀娅庨惇瀣緲缂佸嫪娆�', target: 'dashboard' })
  async deleteWidget(
    @Param('id') widgetId: string,
    @Request() req: Request,
  ): Promise<Result<void>> {
    const user = req.user as any;
    await this.dashboardService.deleteWidget(widgetId, user.id);
    return Result.success(null, '閻婢樼紒鍕閸掔娀娅庨幋鎰');
  }

  @Post('widgets/:id/refresh')
  @ApiOperation({
    summary: '閸掗攱鏌婇惇瀣緲缂佸嫪娆㈤弫鐗堝祦',
    description: '閸掗攱鏌婇幐鍥х暰閻婢樼紒鍕閻ㄥ嫭鏆熼幑?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiParam({ name: 'id', description: '缂佸嫪娆D' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閸掗攱鏌婇幋鎰',
    type: DashboardWidgetResponseDto,
  })
  @Permissions(['dashboard:widget:refresh'])
  @Audit({ action: '閸掗攱鏌婇惇瀣緲缂佸嫪娆㈤弫鐗堝祦', target: 'dashboard' })
  async refreshWidget(
    @Param('id') widgetId: string,
    @Request() req: Request,
  ): Promise<Result<DashboardWidgetResponseDto>> {
    const user = req.user as any;
    const widget = await this.dashboardService.refreshWidget(widgetId, user.id);
    return Result.success(widget, '閻婢樼紒鍕閺佺増宓侀崚閿嬫煀閹存劕濮�');
  }

  @Get('export-queue/status')
  @ApiOperation({
    summary: '閼惧嘲褰囩€电厧鍤梼鐔峰灙閻樿埖鈧�?',
    description: '閼惧嘲褰囩€电厧鍤禒璇插闂冪喎鍨惃鍕秼閸撳秶濮搁幀?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
  })
  @Roles(['admin'])
  @Permissions(['dashboard:export:queue'])
  @Audit({ action: '閺屻儳婀呯€电厧鍤梼鐔峰灙閻樿埖鈧�?', target: 'dashboard' })
  async getExportQueueStatus(): Promise<Result<any>> {
    const status = await this.dashboardService.getExportQueueStatus();
    return Result.success(status);
  }

  @Post('export-queue/cleanup')
  @ApiOperation({
    summary: '濞撳懐鎮婄€电厧鍤梼鐔峰灙',
    description: '濞撳懐鎮婄€电厧鍤梼鐔峰灙娑擃厾娈戦弮褌鎹㈤崝?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '濞撳懐鎮婇幋鎰',
  })
  @Roles(['admin'])
  @Permissions(['dashboard:export:queue'])
  @Audit({ action: '濞撳懐鎮婄€电厧鍤梼鐔峰灙', target: 'dashboard' })
  async cleanupExportQueue(): Promise<Result<any>> {
    const result = await this.dashboardService.cleanupExportQueue();
    return Result.success(result, '鐎电厧鍤梼鐔峰灙濞撳懐鎮婄€瑰本鍨�');
  }

  @Get('system/stats')
  @ApiOperation({
    summary: '閼惧嘲褰囩化鑽ょ埠缂佺喕顓�',
    description: '閼惧嘲褰嘍ashboard濡€虫健閻ㄥ嫮閮寸紒鐔虹埠鐠佲€蹭繆閹�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閼惧嘲褰囬幋鎰',
  })
  @Roles(['admin'])
  @Permissions(['dashboard:system:stats'])
  @Audit({ action: '閺屻儳婀呯化鑽ょ埠缂佺喕顓�', target: 'dashboard' })
  async getSystemStats(): Promise<Result<any>> {
    const stats = await this.dashboardService.getSystemStats();
    return Result.success(stats);
  }
}
