import { Controller, Get, Post, Put, Delete, Param, Body, HttpCode, UnauthorizedException } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import { StaffPolicy } from '../auth/staff.policy.js';
import type { User } from '../auth/users.service.js';
import type { GuestProfileUpdate } from './guests.service.js';
import { GuestsService } from './guests.service.js';

@Can.Anyone()
@Controller('guests')
export class GuestsController {
  constructor(private readonly guestsService: GuestsService) {}

  @Get()
  @Can(StaffPolicy, 'authorize')
  async findAll() {
    return this.guestsService.findAll();
  }

  @Post()
  @Can(StaffPolicy, 'authorize')
  @HttpCode(201)
  async create(@Body() dto: {
    firstName: string;
    lastName: string;
    email?: string;
    phone: string;
    idNumber: string;
    emergencyContact?: string;
  }) {
    return this.guestsService.create(dto);
  }

  @Get('me')
  async getMyProfile(@CurrentUser() user: User | null) {
    if (user?.role !== 'GUEST') throw new UnauthorizedException();
    return this.guestsService.findByUserId(user.id);
  }

  @Put('me')
  async updateMyProfile(
    @CurrentUser() user: User | null,
    @Body() dto: GuestProfileUpdate,
  ) {
    if (user?.role !== 'GUEST') throw new UnauthorizedException();
    return this.guestsService.updateByUserId(user.id, dto);
  }

  @Get(':id')
  @Can(StaffPolicy, 'authorize')
  async findOne(@Param('id') id: string) {
    return this.guestsService.findOne(Number(id));
  }

  @Put(':id')
  @Can(StaffPolicy, 'authorize')
  async update(
    @Param('id') id: string,
    @Body() dto: Partial<{
      firstName: string;
      lastName: string;
      email?: string;
      phone: string;
      idNumber: string;
      emergencyContact?: string;
    }>,
  ) {
    return this.guestsService.update(Number(id), dto);
  }

  @Get(':id/history')
  @Can(StaffPolicy, 'authorize')
  async getGuestHistory(@Param('id') id: string) {
    return this.guestsService.getGuestHistory(Number(id));
  }

  @Delete(':id')
  @Can(StaffPolicy, 'authorize')
  @HttpCode(204)
  async remove(@Param('id') id: string) {
    return this.guestsService.remove(Number(id));
  }
}