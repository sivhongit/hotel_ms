import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { DashboardService } from './dashboard.service.js';

@Can.Anyone()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  async getStats() {
    return this.dashboardService.getStats();
  }

  @Get('monthly-revenue')
  async getMonthlyRevenue(@Query('months') months?: string) {
    return this.dashboardService.getMonthlyRevenue(months ? parseInt(months) : 12);
  }

  @Get('reservation-trends')
  async getReservationTrends(@Query('months') months?: string) {
    return this.dashboardService.getReservationTrends(months ? parseInt(months) : 12);
  }

  @Get('room-occupancy')
  async getRoomOccupancy() {
    return this.dashboardService.getRoomOccupancy();
  }

  @Get('payment-statistics')
  async getPaymentStatistics() {
    return this.dashboardService.getPaymentStatistics();
  }

  @Get('recent-reservations')
  async getRecentReservations(@Query('limit') limit?: string) {
    return this.dashboardService.getRecentBookings(limit ? parseInt(limit) : 10);
  }

  @Get('recent-activities')
  async getRecentActivities(@Query('limit') limit?: string) {
    return this.dashboardService.getRecentActivities(limit ? parseInt(limit) : 10);
  }

  @Get('rooms')
  async getRooms() {
    return this.dashboardService.getRooms();
  }

  @Get('room-types')
  async getRoomTypes() {
    return this.dashboardService.getRoomTypes();
  }

  @Post('rooms')
  @HttpCode(201)
  async createRoom(@Body() dto: { roomNumber: string; roomTypeId: number; floor?: number }) {
    return this.dashboardService.createRoom(dto);
  }

  @Patch('rooms/:id')
  async updateRoom(
    @Param('id') id: string,
    @Body() dto: { roomNumber?: string; roomTypeId?: number; floor?: number; status?: string },
  ) {
    return this.dashboardService.updateRoom(Number(id), dto);
  }

  @Delete('rooms/:id')
  @HttpCode(204)
  async deleteRoom(@Param('id') id: string) {
    return this.dashboardService.deleteRoom(Number(id));
  }
}