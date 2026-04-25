import { Controller, Get, Post, Body, Param, Patch, Delete, Query } from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@Controller('governance/config')
@Roles('admin')
export class ConfigurationController {
  @Get()
  findAll(@Query() query: any) { return { data: [], total: 0 }; }

  @Get(':id')
  findOne(@Param('id') id: string) { return { id }; }

  @Post()
  @Permissions('config:create')
  create(@Body() dto: any) { return dto; }

  @Patch(':id')
  @Permissions('config:update')
  update(@Param('id') id: string, @Body() dto: any) { return { id, ...dto }; }

  @Delete(':id')
  @Permissions('config:delete')
  remove(@Param('id') id: string) { return { id }; }
}
