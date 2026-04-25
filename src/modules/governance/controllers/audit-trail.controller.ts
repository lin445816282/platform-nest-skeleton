import { Controller, Get, Param, Query } from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator';

@Controller('governance/audit-trails')
@Roles('admin')
export class AuditTrailController {
  @Get()
  findAll(@Query() query: any) { return { data: [], total: 0 }; }

  @Get(':id')
  findOne(@Param('id') id: string) { return { id }; }
}
