import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

@Injectable()
export class ReportsService {
  constructor(private dataSource: DataSource) {}

  async getOverview(from?: string, to?: string) {
    if ((from === undefined) !== (to === undefined)) {
      throw new BadRequestException('Both start and end dates are required');
    }

    if (from !== undefined && to !== undefined) {
      if (!isValidDate(from) || !isValidDate(to)) {
        throw new BadRequestException('Dates must use YYYY-MM-DD format');
      }
      if (from > to) {
        throw new BadRequestException('The start date must be on or before the end date');
      }
    }

    const dateParams = from !== undefined && to !== undefined ? [from, to] : [];
    const reservationDateFilter =
      dateParams.length > 0 ? 'WHERE check_in BETWEEN $1::date AND $2::date' : '';
    const invoiceDateFilter =
      dateParams.length > 0 ? 'WHERE r.check_in BETWEEN $1::date AND $2::date' : '';
    const recentReservationDateFilter =
      dateParams.length > 0 ? 'WHERE res.check_in BETWEEN $1::date AND $2::date' : '';
    const [reservationStats, roomStats, invoiceStats, reservations] = await Promise.all([
      this.dataSource.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
           COUNT(*) FILTER (WHERE status = 'CONFIRMED')::int AS confirmed,
           COUNT(*) FILTER (WHERE status = 'CHECKED_IN')::int AS "checkedIn",
           COUNT(*) FILTER (WHERE status = 'CHECKED_OUT')::int AS "checkedOut",
           COUNT(*) FILTER (WHERE status = 'CANCELED')::int AS canceled
         FROM reservations
         ${reservationDateFilter}`,
        dateParams,
      ),
      this.dataSource.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS available,
          COUNT(*) FILTER (WHERE status = 'OCCUPIED')::int AS occupied,
          COUNT(*) FILTER (WHERE status = 'MAINTENANCE')::int AS maintenance,
          COUNT(*) FILTER (WHERE status = 'RESERVED')::int AS reserved,
          COUNT(*) FILTER (WHERE status = 'CLEANING')::int AS cleaning
        FROM rooms
      `),
      this.dataSource.query(
        `SELECT
           COUNT(i.id)::int AS count,
           COALESCE(SUM(i.total_amount), 0)::text AS "totalAmount",
           COALESCE(SUM(i.paid_amount), 0)::text AS "paidAmount",
           COALESCE(SUM(i.total_amount - i.paid_amount), 0)::text AS "outstandingAmount",
           COUNT(i.id) FILTER (WHERE i.payment_status = 'PENDING')::int AS pending,
           COUNT(i.id) FILTER (WHERE i.payment_status = 'PARTIAL')::int AS partial,
           COUNT(i.id) FILTER (WHERE i.payment_status = 'COMPLETED')::int AS completed
         FROM invoices i
         JOIN reservations r ON r.id = i.reservation_id
         ${invoiceDateFilter}`,
        dateParams,
      ),
      this.dataSource.query(
        `SELECT
           res.id,
           CONCAT(g.first_name, ' ', g.last_name) AS "guestName",
           r.room_number AS "roomNumber",
           rt.name AS "roomTypeName",
           res.check_in AS "checkIn",
           res.check_out AS "checkOut",
           res.status
         FROM reservations res
         JOIN guests g ON g.id = res.guest_id
         JOIN rooms r ON r.id = res.room_id
         JOIN room_types rt ON rt.id = r.room_type_id
         ${recentReservationDateFilter}
         ORDER BY res.check_in DESC, res.id DESC
         LIMIT 100`,
        dateParams,
      ),
    ]);

    return {
      from: from ?? null,
      to: to ?? null,
      reservations: reservationStats[0],
      rooms: roomStats[0],
      invoices: invoiceStats[0],
      recentReservations: reservations,
    };
  }

  async getRevenueTrends(period: 'daily' | 'weekly' | 'monthly' | 'annual' = 'monthly') {
    let interval: string;
    let groupBy: string;

    switch (period) {
      case 'daily':
        interval = '30 days';
        groupBy = "to_char(res.created_at, 'YYYY-MM-DD')";
        break;
      case 'weekly':
        interval = '12 weeks';
        groupBy = "to_char(res.created_at, 'IYYY-IW')";
        break;
      case 'monthly':
        interval = '12 months';
        groupBy = "to_char(res.created_at, 'YYYY-MM')";
        break;
      case 'annual':
        interval = '5 years';
        groupBy = "to_char(res.created_at, 'YYYY')";
        break;
    }

    const query = `
      SELECT
        ${groupBy} AS period,
        COALESCE(SUM(i.total_amount), 0)::text AS "totalAmount",
        COALESCE(SUM(i.paid_amount), 0)::text AS "paidAmount",
        COALESCE(SUM(i.total_amount - i.paid_amount), 0)::text AS "outstandingAmount",
        COUNT(i.id)::int AS count
      FROM invoices i
      JOIN reservations res ON res.id = i.reservation_id
      WHERE res.created_at >= (now() - interval '${interval}')::timestamp
      GROUP BY ${groupBy}
      ORDER BY period ASC
    `;

    const results = await this.dataSource.query(query);

    return results.map((row: any) => ({
      period: row.period,
      totalAmount: row.totalAmount,
      paidAmount: row.paidAmount,
      outstandingAmount: row.outstandingAmount,
      count: row.count,
    }));
  }
}