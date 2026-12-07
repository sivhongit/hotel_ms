import { BadRequestException, Body, Controller, Param, Patch } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { HousekeepingPolicy } from '../auth/housekeeping.policy.js';
import { DashboardService } from './dashboard.service.js';

@Can(HousekeepingPolicy, 'authorize')
@Controller('dashboard/rooms')
export class HousekeepingController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Patch(':id/housekeeping')
  async updateRoomStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    const roomId = Number(id);
    if (!Number.isInteger(roomId)) throw new BadRequestException('A valid room ID is required');
    return this.dashboardService.setHousekeepingStatus(roomId, body?.status);
  }
}
