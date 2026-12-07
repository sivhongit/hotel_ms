import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { StaffPolicy } from '../auth/staff.policy.js';
import { ReportsService } from './reports.service.js';

@Can(StaffPolicy, 'authorize')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  async getOverview(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reportsService.getOverview(from, to);
  }

  @Get('revenue-trends')
  async getRevenueTrends(@Query('period') period: 'daily' | 'weekly' | 'monthly' | 'annual' = 'monthly') {
    return this.reportsService.getRevenueTrends(period);
  }
}
