import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DashboardController } from './dashboard.controller.js';
import { HousekeepingController } from './housekeeping.controller.js';
import { DashboardService } from './dashboard.service.js';
import { HousekeepingPolicy } from '../auth/housekeeping.policy.js';

@Module({
  imports: [AuthModule],
  controllers: [DashboardController, HousekeepingController],
  providers: [DashboardService, HousekeepingPolicy],
  exports: [DashboardService],
})
export class DashboardModule {}