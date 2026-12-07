import {
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  UnauthorizedException,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '../auth/users.service.js';
import { StaffNotificationsService } from './staff-notifications.service.js';

@Can.Anyone()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: StaffNotificationsService) {}

  @Get()
  async findMine(@CurrentUser() user: User | null) {
    this.assertStaff(user);
    return this.notifications.listForUser(user.id, user.role);
  }

  @Patch('read-all')
  @HttpCode(200)
  async markAllRead(@CurrentUser() user: User | null) {
    this.assertStaff(user);
    return this.notifications.markAllRead(user.id);
  }

  @Patch(':id/read')
  @HttpCode(200)
  async markRead(@CurrentUser() user: User | null, @Param('id') id: string) {
    this.assertStaff(user);
    const notificationId = Number(id);
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      throw new NotFoundException('Notification not found');
    }
    return this.notifications.markRead(user.id, notificationId);
  }

  private assertStaff(user: User | null): asserts user is User {
    if (!user) throw new UnauthorizedException();
    if (user.role === 'GUEST') {
      throw new ForbiddenException('Notifications are available to staff accounts only');
    }
  }
}
