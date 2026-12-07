import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import type { User } from '../auth/users.service.js';

export type StaffNotificationType =
  | 'NEW_RESERVATION'
  | 'RESERVATION_CANCELLED'
  | 'TODAYS_ARRIVAL'
  | 'TODAYS_DEPARTURE'
  | 'UNPAID_BALANCE'
  | 'HOUSEKEEPING';

export type StaffNotificationRole = Extract<User['role'], 'ADMIN' | 'RECEPTIONIST' | 'HOUSEKEEPING'>;

export interface StaffNotificationDraft {
  type: StaffNotificationType;
  title: string;
  message: string;
  entityType: 'RESERVATION' | 'ROOM' | 'INVOICE';
  entityId: number;
  dedupeKey: string;
}

export async function notifyStaffRoles(
  manager: Pick<EntityManager, 'query'>,
  roles: StaffNotificationRole[],
  notification: StaffNotificationDraft,
) {
  await manager.query(
    `INSERT INTO staff_notifications (
       user_id, type, title, message, entity_type, entity_id, dedupe_key
     )
     SELECT
       id, $1, $2, $3, $4, $5, $6 || ':' || id::text
     FROM users
     WHERE role = ANY($7::text[])
     ON CONFLICT (dedupe_key) DO NOTHING`,
    [
      notification.type,
      notification.title,
      notification.message,
      notification.entityType,
      notification.entityId,
      notification.dedupeKey,
      roles,
    ],
  );
}

@Injectable()
export class StaffNotificationsService {
  constructor(private readonly dataSource: DataSource) {}

  async listForUser(userId: number, role: User['role']) {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException('A valid staff user is required');
    }

    await this.createDailyAlerts(userId, role);

    const [items, [unreadResult]] = await Promise.all([
      this.dataSource.query(
        `SELECT
           id,
           type,
           title,
           message,
           entity_type AS "entityType",
           entity_id AS "entityId",
           created_at AS "createdAt",
           read_at AS "readAt"
         FROM staff_notifications
         WHERE user_id = $1
         ORDER BY created_at DESC, id DESC
         LIMIT 50`,
        [userId],
      ),
      this.dataSource.query(
        `SELECT COUNT(*)::int AS count
         FROM staff_notifications
         WHERE user_id = $1 AND read_at IS NULL`,
        [userId],
      ),
    ]);

    return { items, unreadCount: unreadResult?.count ?? 0 };
  }

  async markRead(userId: number, notificationId: number) {
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      throw new BadRequestException('A valid notification ID is required');
    }
    const [notification] = await this.dataSource.query(
      `UPDATE staff_notifications
       SET read_at = COALESCE(read_at, NOW())
       WHERE id = $1 AND user_id = $2
       RETURNING id, read_at AS "readAt"`,
      [notificationId, userId],
    );
    if (!notification) throw new NotFoundException('Notification not found');
    return notification;
  }

  async markAllRead(userId: number) {
    const notifications = await this.dataSource.query(
      `UPDATE staff_notifications
       SET read_at = NOW()
       WHERE user_id = $1 AND read_at IS NULL
       RETURNING id`,
      [userId],
    );
    return { updatedCount: notifications.length };
  }

  private async createDailyAlerts(userId: number, role: User['role']) {
    if (role === 'ADMIN' || role === 'RECEPTIONIST') {
      await this.dataSource.query(
        `INSERT INTO staff_notifications (
           user_id, type, title, message, entity_type, entity_id, dedupe_key
         )
         SELECT
           $1, 'TODAYS_ARRIVAL', 'Arrival today',
           CONCAT('Reservation #', res.id, ' for room ', room.room_number,
                  ' arrives today for ', guest.first_name, ' ', guest.last_name, '.'),
           'RESERVATION', res.id,
           'daily:arrival:' || $1::text || ':' || res.id::text || ':' || CURRENT_DATE::text
         FROM reservations res
         JOIN guests guest ON guest.id = res.guest_id
         JOIN rooms room ON room.id = res.room_id
         WHERE res.check_in = CURRENT_DATE
           AND res.status IN ('CONFIRMED', 'CHECKED_IN')
         ON CONFLICT (dedupe_key) DO NOTHING`,
        [userId],
      );
      await this.dataSource.query(
        `INSERT INTO staff_notifications (
           user_id, type, title, message, entity_type, entity_id, dedupe_key
         )
         SELECT
           $1, 'TODAYS_DEPARTURE', 'Departure today',
           CONCAT('Reservation #', res.id, ' for room ', room.room_number,
                  ' checks out today for ', guest.first_name, ' ', guest.last_name, '.'),
           'RESERVATION', res.id,
           'daily:departure:' || $1::text || ':' || res.id::text || ':' || CURRENT_DATE::text
         FROM reservations res
         JOIN guests guest ON guest.id = res.guest_id
         JOIN rooms room ON room.id = res.room_id
         WHERE res.check_out = CURRENT_DATE
           AND res.status IN ('CHECKED_IN', 'CHECKED_OUT')
         ON CONFLICT (dedupe_key) DO NOTHING`,
        [userId],
      );
      await this.dataSource.query(
        `INSERT INTO staff_notifications (
           user_id, type, title, message, entity_type, entity_id, dedupe_key
         )
         SELECT
           $1, 'UNPAID_BALANCE', 'Unpaid balance',
           CONCAT('Invoice #', invoice.id, ' for reservation #', res.id,
                  ' has ', (invoice.total_amount - invoice.paid_amount)::text, ' outstanding.'),
           'INVOICE', invoice.id,
           'daily:unpaid:' || $1::text || ':' || invoice.id::text || ':' || CURRENT_DATE::text
         FROM invoices invoice
         JOIN reservations res ON res.id = invoice.reservation_id
         WHERE invoice.total_amount > invoice.paid_amount
           AND res.status <> 'CANCELED'
         ON CONFLICT (dedupe_key) DO NOTHING`,
        [userId],
      );
    }

    if (role === 'ADMIN' || role === 'HOUSEKEEPING') {
      await this.dataSource.query(
        `INSERT INTO staff_notifications (
           user_id, type, title, message, entity_type, entity_id, dedupe_key
         )
         SELECT
           $1, 'HOUSEKEEPING', 'Room needs cleaning',
           CONCAT('Room ', room.room_number, ' is marked dirty.'),
           'ROOM', room.id,
           'daily:housekeeping:' || $1::text || ':' || room.id::text || ':' || CURRENT_DATE::text
         FROM rooms room
         WHERE room.housekeeping_status = 'DIRTY'
           AND room.status <> 'MAINTENANCE'
         ON CONFLICT (dedupe_key) DO NOTHING`,
        [userId],
      );
    }
  }
}
