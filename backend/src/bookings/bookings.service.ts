import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { notifyStaffRoles } from '../notifications/staff-notifications.service.js';

@Injectable()
export class BookingsService {
  constructor(private dataSource: DataSource) {}

  findAll(guestId?: number) {
    return this.dataSource.query(`
      SELECT r.id, r.guest_id AS "guestId", r.room_id AS "roomId",
             r.check_in AS "checkIn", r.check_out AS "checkOut",
             r.guest_count AS "guestCount", r.status, r.created_at AS "createdAt",
             CONCAT(g.first_name, ' ', g.last_name) AS "guestName",
             rm.room_number AS "roomNumber", rt.name AS "roomTypeName",
             rt.bed_count AS "bedCount",
             COALESCE(i.total_amount, 0)::text AS "invoiceTotal",
             COALESCE(i.room_charges, 0)::text AS "invoiceRoomCharges",
             COALESCE(i.service_charges, 0)::text AS "invoiceServiceCharges",
             COALESCE(i.paid_amount, 0)::text AS "invoicePaid",
             COALESCE((
               SELECT SUM(t.amount)
               FROM payment_transactions t
               WHERE t.invoice_id = i.id
                 AND t.transaction_type = 'PAYMENT'
                 AND t.status = 'PENDING'
             ), 0)::text AS "invoicePending"
      FROM reservations r
      JOIN guests g ON g.id = r.guest_id
      JOIN rooms rm ON rm.id = r.room_id
      JOIN room_types rt ON rt.id = rm.room_type_id
      LEFT JOIN invoices i ON i.reservation_id = r.id
      WHERE ($1::integer IS NULL OR r.guest_id = $1)
      ORDER BY r.id DESC
    `, [guestId ?? null]);
  }

  async createBooking(
    dto: { guestId: number; roomId: number; checkIn: string; checkOut: string; guestCount?: number },
    userId: number,
  ) {
    const checkInDate = new Date(dto.checkIn);
    const checkOutDate = new Date(dto.checkOut);
    if (
      Number.isNaN(checkInDate.getTime()) ||
      Number.isNaN(checkOutDate.getTime()) ||
      checkOutDate <= checkInDate
    ) {
      throw new BadRequestException('checkOut must be after checkIn');
    }
    const guestCount = dto.guestCount ?? 1;
    if (!Number.isInteger(guestCount) || guestCount < 1) {
      throw new BadRequestException('At least one guest is required');
    }

    return this.dataSource.transaction(async (manager) => {
      const [room] = await manager.query(
        `SELECT rm.id, rm.room_number AS "roomNumber", rm.status,
                rm.housekeeping_status AS "housekeepingStatus",
                rt.price_per_night AS "pricePerNight",
                rt.max_occupancy AS "maxOccupancy"
         FROM rooms rm
         JOIN room_types rt ON rt.id = rm.room_type_id
         WHERE rm.id = $1
         FOR UPDATE OF rm`,
        [dto.roomId],
      );
      if (!room) throw new NotFoundException('Room not found');
      if (room.status === 'MAINTENANCE') {
        throw new ConflictException('Room is under maintenance');
      }
      if (guestCount > room.maxOccupancy) {
        throw new BadRequestException('Guest count exceeds this room’s maximum occupancy');
      }

      const overlaps = await manager.query(
        `SELECT id FROM reservations
         WHERE room_id = $1 AND status IN ('CONFIRMED', 'CHECKED_IN')
           AND check_in < $3 AND check_out > $2`,
        [dto.roomId, dto.checkIn, dto.checkOut],
      );
      if (overlaps.length > 0) {
        throw new ConflictException('Room is already reserved for the selected dates');
      }

      const [created] = await manager.query(
        `INSERT INTO reservations (guest_id, room_id, check_in, check_out, guest_count, status, created_by)
         VALUES ($1, $2, $3, $4, $5, 'CONFIRMED', $6)
         RETURNING id, guest_id AS "guestId", room_id AS "roomId", check_in AS "checkIn",
                   check_out AS "checkOut", guest_count AS "guestCount", status, created_at AS "createdAt"`,
        [dto.guestId, dto.roomId, dto.checkIn, dto.checkOut, guestCount, userId],
      );

      const nights = Math.max(
        1,
        Math.ceil((new Date(dto.checkOut).getTime() - new Date(dto.checkIn).getTime()) / 86400000),
      );
      const roomCharges = (nights * Number(room.pricePerNight)).toFixed(2);
      const serviceCharges = (Number(roomCharges) * 0.1).toFixed(2);
      const totalAmount = (Number(roomCharges) + Number(serviceCharges)).toFixed(2);

      await manager.query(
        `INSERT INTO invoices (reservation_id, room_charges, service_charges, total_amount, paid_amount, payment_status)
         VALUES ($1, $2, $3, $4, '0.00', 'PENDING')
         ON CONFLICT (reservation_id) DO NOTHING`,
        [created.id, roomCharges, serviceCharges, totalAmount],
      );

      const [invoice] = await manager.query(
        `SELECT total_amount::text AS "invoiceTotal",
                room_charges::text AS "invoiceRoomCharges",
                service_charges::text AS "invoiceServiceCharges"
         FROM invoices WHERE reservation_id = $1`,
        [created.id],
      );
      await notifyStaffRoles(
        manager,
        ['ADMIN', 'RECEPTIONIST'],
        {
          type: 'NEW_RESERVATION',
          title: 'New reservation',
          message: `Reservation #${created.id} for room ${room.roomNumber} arrives ${dto.checkIn}.`,
          entityType: 'RESERVATION',
          entityId: created.id,
          dedupeKey: `event:new-reservation:${created.id}`,
        },
      );
      return { ...created, ...invoice };
    });
  }

  async checkIn(bookingId: number) {
    return this.dataSource.transaction(async (manager) => {
      const [booking] = await manager.query(
        `SELECT id, room_id AS "roomId", status
         FROM reservations WHERE id = $1 FOR UPDATE`,
        [bookingId],
      );
      if (!booking) throw new NotFoundException('Reservation not found');
      if (booking.status !== 'CONFIRMED') {
        throw new ConflictException('Only confirmed reservations can be checked in');
      }

      const [room] = await manager.query(
        `SELECT id, status, housekeeping_status AS "housekeepingStatus"
         FROM rooms WHERE id = $1 FOR UPDATE`,
        [booking.roomId],
      );
      if (!room) throw new NotFoundException('Room not found');
      if (room.status === 'MAINTENANCE') {
        throw new ConflictException('Room is under maintenance');
      }
      if (room.housekeepingStatus !== 'CLEAN') {
        throw new ConflictException('Room must be clean before check-in');
      }

      const [occupiedBooking] = await manager.query(
        `SELECT id FROM reservations
         WHERE room_id = $1 AND status = 'CHECKED_IN'
         LIMIT 1`,
        [booking.roomId],
      );
      if (occupiedBooking) {
        throw new ConflictException('Room already has a checked-in reservation');
      }

      const [checkedIn] = await manager.query(
        `UPDATE reservations SET status = 'CHECKED_IN' WHERE id = $1
         RETURNING id, room_id AS "roomId", status`,
        [bookingId],
      );
      await manager.query(`UPDATE rooms SET status = 'OCCUPIED' WHERE id = $1`, [booking.roomId]);
      return checkedIn;
    });
  }

  async checkOut(
    bookingId: number,
    dto: { amount: number; paymentMethod: string } | null,
  ) {
    if (!dto || typeof dto.amount !== 'number' || !Number.isFinite(dto.amount) || dto.amount < 0) {
      throw new BadRequestException('Payment amount must be a non-negative number');
    }

    const amountCents = Math.round(dto.amount * 100);
    if (Math.abs(dto.amount * 100 - amountCents) > 0.000001) {
      throw new BadRequestException('Payment amount can have at most two decimal places');
    }
    const paymentMethods = ['CASH', 'CREDIT_DEBIT_CARD'];
    if (amountCents > 0 && !paymentMethods.includes(dto.paymentMethod)) {
      throw new BadRequestException('Choose a valid payment method');
    }
    return this.dataSource.transaction(async (manager) => {
      const [booking] = await manager.query(
        `SELECT id, room_id AS "roomId", status
         FROM reservations WHERE id = $1 FOR UPDATE`,
        [bookingId],
      );
      if (!booking) throw new NotFoundException('Reservation not found');
      if (booking.status !== 'CHECKED_IN') {
        throw new ConflictException('Only checked-in reservations can be checked out');
      }

      const [room] = await manager.query(
        `SELECT id, room_number AS "roomNumber" FROM rooms WHERE id = $1 FOR UPDATE`,
        [booking.roomId],
      );
      if (!room) throw new NotFoundException('Room not found');

      const [invoice] = await manager.query(
        `SELECT id, total_amount, paid_amount
         FROM invoices WHERE reservation_id = $1 FOR UPDATE`,
        [bookingId],
      );
      if (!invoice) throw new NotFoundException('Invoice not found for reservation');

      const totalCents = Math.round(Number(invoice.total_amount) * 100);
      const paidCents = Math.round(Number(invoice.paid_amount) * 100);
      let pendingCents = 0;
      if (amountCents > 0) {
        const [pending] = await manager.query(
          `SELECT COALESCE(SUM(amount), 0)::text AS total
           FROM payment_transactions
           WHERE invoice_id = $1
             AND transaction_type = 'PAYMENT'
             AND status = 'PENDING'`,
          [invoice.id],
        );
        pendingCents = Math.round(Number(pending.total) * 100);
      }
      const remainingCents = Math.max(0, totalCents - paidCents - pendingCents);
      if (amountCents > remainingCents) {
        throw new BadRequestException(
          `Payment amount exceeds the available balance. Remaining: ${(remainingCents / 100).toFixed(2)}`,
        );
      }

      if (amountCents > 0) {
        const newPaidCents = paidCents + amountCents;
        const paymentStatus = newPaidCents >= totalCents ? 'COMPLETED' : 'PARTIAL';
        await manager.query(
          `UPDATE invoices
           SET paid_amount = $1, payment_status = $2, payment_method = $3
           WHERE id = $4`,
          [(newPaidCents / 100).toFixed(2), paymentStatus, dto.paymentMethod, invoice.id],
        );
        await manager.query(
          `INSERT INTO payment_transactions (
             invoice_id, transaction_type, amount, payment_method, status, mode,
             note
           )
           VALUES ($1, 'PAYMENT', $2, $3, 'PAID', 'MANUAL', 'Recorded manually at checkout')`,
          [invoice.id, (amountCents / 100).toFixed(2), dto.paymentMethod],
        );
      }

      const [checkedOut] = await manager.query(
        `UPDATE reservations
         SET status = 'CHECKED_OUT'
         WHERE id = $1
         RETURNING id, room_id AS "roomId", status`,
        [bookingId],
      );
      await this.syncRoomStatus(manager, booking.roomId);
      await manager.query(
        `UPDATE rooms SET housekeeping_status = 'DIRTY' WHERE id = $1`,
        [booking.roomId],
      );
      await notifyStaffRoles(
        manager,
        ['ADMIN', 'HOUSEKEEPING'],
        {
          type: 'HOUSEKEEPING',
          title: 'Room needs cleaning',
          message: `Room ${room.roomNumber} was marked dirty after checkout.`,
          entityType: 'ROOM',
          entityId: booking.roomId,
          dedupeKey: `event:checkout-housekeeping:${bookingId}`,
        },
      );
      return checkedOut;
    });
  }

  async cancelBooking(bookingId: number, guestId?: number) {
    return this.dataSource.transaction(async (manager) => {
      const [booking] = await manager.query(
        `SELECT room_id AS "roomId", status FROM reservations
         WHERE id = $1 AND ($2::integer IS NULL OR guest_id = $2) FOR UPDATE`,
        [bookingId, guestId ?? null],
      );
      if (!booking) throw new NotFoundException('Reservation not found');

      if (booking.status === 'CHECKED_IN') {
        const [room] = await manager.query(`SELECT id FROM rooms WHERE id = $1 FOR UPDATE`, [
          booking.roomId,
        ]);
        if (!room) throw new NotFoundException('Room not found');
      }

      const [updated] = await manager.query(
        `UPDATE reservations SET status = 'CANCELED' WHERE id = $1 RETURNING id, room_id AS "roomId", status`,
        [bookingId],
      );
      await notifyStaffRoles(
        manager,
        ['ADMIN', 'RECEPTIONIST'],
        {
          type: 'RESERVATION_CANCELLED',
          title: 'Reservation cancelled',
          message: `Reservation #${bookingId} has been cancelled.`,
          entityType: 'RESERVATION',
          entityId: bookingId,
          dedupeKey: `event:reservation-cancelled:${bookingId}`,
        },
      );
      if (booking.status === 'CHECKED_IN') {
        await this.syncRoomStatus(manager, booking.roomId);
      }
      return updated;
    });
  }

  private async syncRoomStatus(manager: EntityManager, roomId: number) {
    await manager.query(
      `UPDATE rooms r
       SET status = CASE
         WHEN EXISTS (
           SELECT 1 FROM reservations b WHERE b.room_id = r.id AND b.status = 'CHECKED_IN'
         ) THEN 'OCCUPIED'
         WHEN r.status = 'MAINTENANCE' THEN 'MAINTENANCE'
         ELSE 'AVAILABLE'
       END
       WHERE r.id = $1`,
      [roomId],
    );
  }
}