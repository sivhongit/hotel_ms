import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { NotificationsController } from './notifications.controller.js';
import { StaffNotificationsService } from './staff-notifications.service.js';

@Module({
  imports: [AuthModule],
  controllers: [NotificationsController],
  providers: [StaffNotificationsService],
  exports: [StaffNotificationsService],
})
export class NotificationsModule {}
