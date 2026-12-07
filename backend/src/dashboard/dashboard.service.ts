import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { notifyStaffRoles } from '../notifications/staff-notifications.service.js';

@Injectable()
export class DashboardService {
  constructor(private dataSource: DataSource) {}

  async getStats() {
    const [
      roomsResult,
      activeBookingsResult,
      totalCollectedResult,
      totalGuestsResult,
      reservedRoomsResult,
      todayCheckInsResult,
      todayCheckOutsResult,
      totalRevenueResult,
      occupiedTonightResult,
      unpaidBalanceResult,
    ] = await Promise.all([
      this.dataSource.query(`
        SELECT
          COUNT(*)::int AS "totalRooms",
          COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS "availableRooms",
          COUNT(*) FILTER (WHERE status = 'OCCUPIED')::int AS "occupiedRooms",
          COUNT(*) FILTER (WHERE status = 'RESERVED')::int AS "reservedRooms",
          COUNT(*) FILTER (WHERE status = 'CLEANING')::int AS "cleaningRooms",
          COUNT(*) FILTER (WHERE status = 'MAINTENANCE')::int AS "maintenanceRooms"
        FROM rooms
      `),
      this.dataSource.query(
        `SELECT COUNT(*)::int AS count FROM reservations WHERE status IN ('CONFIRMED', 'CHECKED_IN')`,
      ),
      this.dataSource.query(
        `SELECT COALESCE(SUM(paid_amount)::numeric, 0)::text AS total FROM invoices`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*)::int AS count FROM guests`,
      ),
      this.dataSource.query(`
        SELECT COUNT(DISTINCT r.id)::int AS count
        FROM rooms r
        JOIN reservations res ON res.room_id = r.id
        WHERE res.status IN ('PENDING', 'CONFIRMED')
      `),
      this.dataSource.query(`
        SELECT COUNT(*)::int AS count
        FROM reservations
        WHERE status = 'CONFIRMED' AND check_in = CURRENT_DATE
      `),
      this.dataSource.query(`
        SELECT COUNT(*)::int AS count
        FROM reservations
        WHERE status = 'CHECKED_IN' AND check_out = CURRENT_DATE
      `),
      this.dataSource.query(
        `SELECT COALESCE(SUM(total_amount)::numeric, 0)::text AS total FROM invoices`,
      ),
      this.dataSource.query(`
        SELECT COUNT(DISTINCT room_id)::int AS count
        FROM reservations
        WHERE status IN ('CONFIRMED', 'CHECKED_IN')
          AND check_in <= CURRENT_DATE
          AND check_out > CURRENT_DATE
      `),
      this.dataSource.query(`
        SELECT COALESCE(SUM(total_amount - paid_amount)::numeric, 0)::text AS total
        FROM invoices
        WHERE total_amount > paid_amount
      `),
    ]);

    return {
      totalRooms: roomsResult[0]?.totalRooms ?? 0,
      availableRooms: roomsResult[0]?.availableRooms ?? 0,
      occupiedRooms: roomsResult[0]?.occupiedRooms ?? 0,
      reservedRooms: roomsResult[0]?.reservedRooms ?? 0,
      cleaningRooms: roomsResult[0]?.cleaningRooms ?? 0,
      maintenanceRooms: roomsResult[0]?.maintenanceRooms ?? 0,
      totalGuests: totalGuestsResult[0]?.count ?? 0,
      todayCheckIns: todayCheckInsResult[0]?.count ?? 0,
      todayCheckOuts: todayCheckOutsResult[0]?.count ?? 0,
      activeBookings: activeBookingsResult[0]?.count ?? 0,
      totalCollected: totalCollectedResult[0]?.total ?? '0.00',
      totalRevenue: totalRevenueResult[0]?.total ?? '0.00',
      occupiedTonight: occupiedTonightResult[0]?.count ?? 0,
      unpaidBalances: unpaidBalanceResult[0]?.total ?? '0.00',
    };
  }

  async getMonthlyRevenue(months: number = 12) {
    const result = await this.dataSource.query(`
      SELECT
        to_char(date_trunc('month', i.updated_at), 'Mon YYYY') AS period,
        COALESCE(SUM(i.total_amount)::numeric, 0)::text AS "totalInvoiced",
        COALESCE(SUM(i.paid_amount)::numeric, 0)::text AS "totalPaid",
        COALESCE(SUM(i.total_amount - i.paid_amount)::numeric, 0)::text AS outstanding
      FROM invoices i
      WHERE i.updated_at >= (CURRENT_DATE - INTERVAL '${months} months')
      GROUP BY date_trunc('month', i.updated_at)
      ORDER BY date_trunc('month', i.updated_at)
    `);
    return result;
  }

  async getReservationTrends(months: number = 12) {
    const result = await this.dataSource.query(`
      SELECT
        to_char(date_trunc('month', r.check_in), 'Mon YYYY') AS period,
        COUNT(*) FILTER (WHERE r.status = 'PENDING')::int AS pending,
        COUNT(*) FILTER (WHERE r.status = 'CONFIRMED')::int AS confirmed,
        COUNT(*) FILTER (WHERE r.status = 'CHECKED_IN')::int AS "checkedIn",
        COUNT(*) FILTER (WHERE r.status = 'CHECKED_OUT')::int AS "checkedOut",
        COUNT(*) FILTER (WHERE r.status = 'CANCELED')::int AS canceled
      FROM reservations r
      WHERE r.check_in >= (CURRENT_DATE - INTERVAL '${months} months')
      GROUP BY date_trunc('month', r.check_in)
      ORDER BY date_trunc('month', r.check_in)
    `);
    return result;
  }

  async getRoomOccupancy() {
    const result = await this.dataSource.query(`
      SELECT
        rt.name AS "roomType",
        COUNT(r.id)::int AS total,
        COUNT(*) FILTER (WHERE r.status = 'AVAILABLE')::int AS available,
        COUNT(*) FILTER (WHERE r.status = 'OCCUPIED')::int AS occupied,
        COUNT(*) FILTER (WHERE r.status = 'RESERVED')::int AS reserved,
        COUNT(*) FILTER (WHERE r.status = 'CLEANING')::int AS cleaning,
        COUNT(*) FILTER (WHERE r.status = 'MAINTENANCE')::int AS maintenance
      FROM rooms r
      JOIN room_types rt ON rt.id = r.room_type_id
      GROUP BY rt.name
      ORDER BY rt.name
    `);
    return result;
  }

  async getPaymentStatistics() {
    const result = await this.dataSource.query(`
      SELECT
        payment_method AS method,
        COUNT(*)::int AS count,
        COALESCE(SUM(paid_amount)::numeric, 0)::text AS total
      FROM invoices
      WHERE payment_status IN ('PARTIAL', 'COMPLETED')
        AND payment_method IS NOT NULL
      GROUP BY payment_method
    `);
    return result;
  }

  async getRecentBookings(limit: number = 10) {
    const result = await this.dataSource.query(`
      SELECT
        r.id,
        CONCAT(g.first_name, ' ', g.last_name) AS "guestName",
        rm.room_number AS "roomNumber",
        rt.name AS "roomTypeName",
        r.check_in AS "checkIn",
        r.check_out AS "checkOut",
        r.status
      FROM reservations r
      JOIN guests g ON g.id = r.guest_id
      JOIN rooms rm ON rm.id = r.room_id
      JOIN room_types rt ON rt.id = rm.room_type_id
      ORDER BY r.id DESC
      LIMIT $1
    `, [limit]);
    return result;
  }

  async getRecentActivities(limit: number = 10) {
    const result = await this.dataSource.query(`
      SELECT
        'reservation' AS type,
        r.id AS reference_id,
        CONCAT('Reservation #', r.id, ' for ', g.first_name, ' ', g.last_name, ' - ', r.status) AS description,
        r.created_at AS "createdAt"
      FROM reservations r
      JOIN guests g ON g.id = r.guest_id
      UNION ALL
      SELECT
        'payment' AS type,
        i.id AS reference_id,
        CONCAT('Payment of $', i.paid_amount, ' for Invoice #', i.id) AS description,
        i.updated_at AS "createdAt"
      FROM invoices i
      WHERE i.paid_amount > 0
      UNION ALL
      SELECT
        'guest' AS type,
        g.id AS reference_id,
        CONCAT('New guest: ', g.first_name, ' ', g.last_name) AS description,
        g.created_at AS "createdAt"
      FROM guests g
      ORDER BY "createdAt" DESC
      LIMIT $1
    `, [limit]);
    return result;
  }

  async getRooms() {
    const rooms = await this.dataSource.query(`
      SELECT
        r.id,
        r.room_number AS "roomNumber",
        r.status,
        r.housekeeping_status AS "housekeepingStatus",
        r.floor,
        rt.id AS "roomTypeId",
        rt.name AS "roomTypeName",
        rt.bed_count AS "bedCount",
        rt.max_occupancy AS "maxOccupancy",
        rt.bed_configuration AS "bedConfiguration",
        rt.price_per_night::text AS "pricePerNight",
        rt.description,
        rt.images,
        rt.amenities
      FROM rooms r
      JOIN room_types rt ON rt.id = r.room_type_id
      ORDER BY r.room_number
    `);
    return rooms;
  }

  async getRoomTypes() {
    return this.dataSource.query(`
      SELECT
        id,
        name,
        bed_count AS "bedCount",
        max_occupancy AS "maxOccupancy",
        bed_configuration AS "bedConfiguration",
        price_per_night::text AS "pricePerNight",
        description,
        images,
        amenities
      FROM room_types
      ORDER BY bed_count, name
    `);
  }

  async getRoomById(id: number) {
    const [room] = await this.dataSource.query(`
      SELECT
        r.id,
        r.room_number AS "roomNumber",
        r.status,
        r.housekeeping_status AS "housekeepingStatus",
        r.floor,
        rt.id AS "roomTypeId",
        rt.name AS "roomTypeName",
        rt.bed_count AS "bedCount",
        rt.max_occupancy AS "maxOccupancy",
        rt.bed_configuration AS "bedConfiguration",
        rt.price_per_night::text AS "pricePerNight",
        rt.description,
        rt.images,
        rt.amenities
      FROM rooms r
      JOIN room_types rt ON rt.id = r.room_type_id
      WHERE r.id = $1
    `, [id]);
    return room;
  }

  async createRoom(dto: { roomNumber: string; roomTypeId: number; floor?: number } | null) {
    const roomNumber = typeof dto?.roomNumber === 'string' ? dto.roomNumber.trim() : '';
    if (!roomNumber) {
      throw new BadRequestException('Room number is required');
    }
    if (!dto || !Number.isInteger(dto.roomTypeId)) {
      throw new BadRequestException('A valid room type is required');
    }

    const [roomType] = await this.dataSource.query(
      `SELECT id FROM room_types WHERE id = $1`,
      [dto.roomTypeId],
    );
    if (!roomType) {
      throw new NotFoundException('Room type not found');
    }

    const floor = dto.floor ?? null;

    const [room] = await this.dataSource.query(
      `WITH inserted AS (
         INSERT INTO rooms (room_number, room_type_id, status, floor)
         VALUES ($1, $2, 'AVAILABLE', $3)
         ON CONFLICT (room_number) DO NOTHING
         RETURNING id, room_number, room_type_id, status, floor,
                   housekeeping_status AS "housekeepingStatus"
       )
       SELECT
         inserted.id,
         inserted.room_number AS "roomNumber",
         inserted.status,
         inserted.housekeepingStatus,
         inserted.floor,
         rt.name AS "roomTypeName",
         rt.bed_count AS "bedCount",
         rt.price_per_night::text AS "pricePerNight"
       FROM inserted
       JOIN room_types rt ON rt.id = inserted.room_type_id`,
      [roomNumber, dto.roomTypeId, floor],
    );
    if (!room) {
      throw new ConflictException('A room with that number already exists');
    }

    return room;
  }

  async updateRoom(
    id: number,
    dto: { roomNumber?: string; roomTypeId?: number; floor?: number; status?: string },
  ) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('Invalid room ID');
    }

    const [existingRoom] = await this.dataSource.query(
      `SELECT id FROM rooms WHERE id = $1`,
      [id],
    );
    if (!existingRoom) {
      throw new NotFoundException('Room not found');
    }

    const updates: string[] = [];
    const values: unknown[] = [id];
    let paramIndex = 2;

    if (dto.roomNumber !== undefined) {
      const roomNumber = dto.roomNumber.trim();
      if (!roomNumber) {
        throw new BadRequestException('Room number cannot be empty');
      }
      // Check for duplicate room number (excluding current room)
      const [duplicate] = await this.dataSource.query(
        `SELECT id FROM rooms WHERE room_number = $1 AND id != $2`,
        [roomNumber, id],
      );
      if (duplicate) {
        throw new ConflictException('A room with that number already exists');
      }
      updates.push(`room_number = $${paramIndex++}`);
      values.push(roomNumber);
    }

    if (dto.roomTypeId !== undefined) {
      if (!Number.isInteger(dto.roomTypeId)) {
        throw new BadRequestException('A valid room type is required');
      }
      const [roomType] = await this.dataSource.query(
        `SELECT id FROM room_types WHERE id = $1`,
        [dto.roomTypeId],
      );
      if (!roomType) {
        throw new NotFoundException('Room type not found');
      }
      updates.push(`room_type_id = $${paramIndex++}`);
      values.push(dto.roomTypeId);
    }

    if (dto.floor !== undefined) {
      updates.push(`floor = $${paramIndex++}`);
      values.push(dto.floor);
    }

    if (dto.status !== undefined) {
      const validStatuses = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'RESERVED', 'CLEANING'];
      if (!validStatuses.includes(dto.status)) {
        throw new BadRequestException('Invalid room status');
      }
      updates.push(`status = $${paramIndex++}`);
      values.push(dto.status);
    }

    if (updates.length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    const [room] = await this.dataSource.query(
      `WITH updated AS (
         UPDATE rooms
         SET ${updates.join(', ')}
         WHERE id = $1
         RETURNING id, room_number, room_type_id, status, floor,
                   housekeeping_status AS "housekeepingStatus"
       )
       SELECT
         updated.id,
         updated.room_number AS "roomNumber",
         updated.status,
         updated.housekeepingStatus,
         updated.floor,
         rt.name AS "roomTypeName",
         rt.bed_count AS "bedCount",
         rt.price_per_night::text AS "pricePerNight"
       FROM updated
       JOIN room_types rt ON rt.id = updated.room_type_id`,
      values,
    );

    return room;
  }

  async deleteRoom(id: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('Invalid room ID');
    }

    const [existingRoom] = await this.dataSource.query(
      `SELECT id FROM rooms WHERE id = $1`,
      [id],
    );
    if (!existingRoom) {
      throw new NotFoundException('Room not found');
    }

    // Check if room has active reservations
    const [activeReservation] = await this.dataSource.query(
      `SELECT id FROM reservations WHERE room_id = $1 AND status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN')`,
      [id],
    );
    if (activeReservation) {
      throw new ConflictException('Cannot delete room with active reservations');
    }

    await this.dataSource.query(`DELETE FROM rooms WHERE id = $1`, [id]);
    return { success: true };
  }

  async createRoomType(dto: { name: string; bedCount: number; pricePerNight: number } | null) {
    const name = typeof dto?.name === 'string' ? dto.name.trim() : '';
    if (!name) throw new BadRequestException('Room type name is required');
    if (!dto || ![1, 2, 4, 6].includes(dto.bedCount)) {
      throw new BadRequestException('Bed count must be 1, 2, 4, or 6');
    }
    if (
      typeof dto.pricePerNight !== 'number' ||
      !Number.isFinite(dto.pricePerNight) ||
      dto.pricePerNight <= 0 ||
      Math.abs(dto.pricePerNight * 100 - Math.round(dto.pricePerNight * 100)) > 0.000001
    ) {
      throw new BadRequestException('Nightly rate must be a positive amount with at most two decimal places');
    }

    const [existing] = await this.dataSource.query(
      `SELECT id FROM room_types WHERE LOWER(name) = LOWER($1)`,
      [name],
    );
    if (existing) throw new ConflictException('A room type with that name already exists');

    const bedConfiguration = dto.bedCount === 1 ? 'SINGLE' : dto.bedCount === 2 ? 'DOUBLE' : 'BUNK';
    const [roomType] = await this.dataSource.query(
      `INSERT INTO room_types (name, bed_count, max_occupancy, price_per_night, bed_configuration)
       VALUES ($1, $2, $2, $3, $4)
       RETURNING id, name, bed_count AS "bedCount", max_occupancy AS "maxOccupancy",
                 price_per_night::text AS "pricePerNight", bed_configuration AS "bedConfiguration"`,
      [name, dto.bedCount, dto.pricePerNight.toFixed(2), bedConfiguration],
    );
    return roomType;
  }

  async setHousekeepingStatus(id: number, status: string) {
    if (!Number.isInteger(id) || id <= 0) throw new BadRequestException('Invalid room ID');
    if (!['CLEAN', 'DIRTY', 'BEING_CLEANED'].includes(status)) {
      throw new BadRequestException('Invalid housekeeping status');
    }
    return this.dataSource.transaction(async (manager) => {
      const [existingRoom] = await manager.query(
        `SELECT id, room_number AS "roomNumber",
                housekeeping_status AS "housekeepingStatus"
         FROM rooms WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (!existingRoom) throw new NotFoundException('Room not found');
      if (existingRoom.housekeepingStatus === status) return existingRoom;

      const [room] = await manager.query(
        `UPDATE rooms SET housekeeping_status = $1 WHERE id = $2
         RETURNING id, room_number AS "roomNumber",
                   housekeeping_status AS "housekeepingStatus"`,
        [status, id],
      );
      await notifyStaffRoles(
        manager,
        ['ADMIN', 'HOUSEKEEPING'],
        {
          type: 'HOUSEKEEPING',
          title: 'Housekeeping status changed',
          message: `Room ${room.roomNumber} is now ${status.toLowerCase().replaceAll('_', ' ')}.`,
          entityType: 'ROOM',
          entityId: id,
          dedupeKey: `event:housekeeping:${id}:${status}:${Date.now()}`,
        },
      );
      return room;
    });
  }
}