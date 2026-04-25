import { Controller, Get, Param } from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator';

@Controller('governance/api-versions')
@Roles('admin')
export class ApiVersionController {
  @Get()
  findAll() { return { data: [], total: 0 }; }

  @Get(':id')
  findOne(@Param('id') id: string) { return { id }; }
}
