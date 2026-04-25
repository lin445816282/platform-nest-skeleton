import { Controller, Get, Post, Body, Param, Query, Patch, Delete } from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Audit } from '../../auth/decorators/audit.decorator';

@Controller('governance/feature-flags')
@Roles('admin')
export class FeatureFlagController {
  @Get()
  findAll() { return { data: [], total: 0 }; }

  @Get(':id')
  findOne(@Param('id') id: string) { return { id }; }

  @Post()
  @Permissions('feature-flag:create')
  @Audit('create_feature_flag')
  create(@Body() dto: any) { return dto; }

  @Patch(':id')
  @Permissions('feature-flag:update')
  @Audit('update_feature_flag')
  update(@Param('id') id: string, @Body() dto: any) { return { id, ...dto }; }

  @Delete(':id')
  @Permissions('feature-flag:delete')
  @Audit('delete_feature_flag')
  remove(@Param('id') id: string) { return { id }; }
}
