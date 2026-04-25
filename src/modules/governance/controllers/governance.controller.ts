import { Controller, Get } from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator';

@Controller('governance')
@Roles('admin')
export class GovernanceController {
  @Get()
  getStatus() {
    return {
      status: 'running',
      version: '1.0.0',
      features: ['feature-flags', 'health-checks', 'configurations', 'error-codes', 'api-versions', 'audit-trails'],
    };
  }

  @Get('summary')
  getSummary() {
    return {
      totalFeatureFlags: 0,
      totalHealthChecks: 0,
      totalConfigurations: 0,
      totalErrorCodes: 0,
      totalApiVersions: 0,
      totalAuditTrails: 0,
    };
  }
}
