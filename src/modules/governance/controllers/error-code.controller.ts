import { Controller, Get, Post, Body, Param, Patch, Delete } from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator';

@Controller('governance/error-codes')
@Roles('admin')
export class ErrorCodeController {
  @Get()
  findAll() { return { data: [], total: 0 }; }

  @Get(':id')
  findOne(@Param('id') id: string) { return { id }; }

  @Post()
  create(@Body() dto: any) { return dto; }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: any) { return { id, ...dto }; }

  @Delete(':id')
  remove(@Param('id') id: string) { return { id }; }
}
