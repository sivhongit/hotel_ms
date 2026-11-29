import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class GuestsService {
  constructor(private dataSource: DataSource) {}

  findAll() {
    return this.dataSource.query(`
      SELECT
        id,
        first_name AS "firstName",
        last_name AS "lastName",
        email,
        phone,
        id_number AS "idNumber",
        emergency_contact AS "emergencyContact",
        created_at AS "createdAt"
      FROM guests
      ORDER BY id DESC
    `);
  }

  async create(dto: {
    firstName: string;
    lastName: string;
    email?: string;
    phone: string;
    idNumber: string;
    emergencyContact?: string;
  }) {
    const [created] = await this.dataSource.query(
      `INSERT INTO guests (first_name, last_name, email, phone, id_number, emergency_contact)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, first_name AS "firstName", last_name AS "lastName", email, phone,
                 id_number AS "idNumber", emergency_contact AS "emergencyContact",
                 created_at AS "createdAt"`,
      [dto.firstName, dto.lastName, dto.email ?? null, dto.phone, dto.idNumber, dto.emergencyContact ?? null],
    );
    return created;
  }

  async findOne(id: number) {
    const [guest] = await this.dataSource.query(
      `SELECT id, first_name AS "firstName", last_name AS "lastName", email, phone,
              id_number AS "idNumber", emergency_contact AS "emergencyContact",
              created_at AS "createdAt"
       FROM guests WHERE id = $1`,
      [id],
    );
    if (!guest) throw new NotFoundException('Guest not found');
    return guest;
  }

  async update(id: number, dto: Partial<{
    firstName: string;
    lastName: string;
    email?: string;
    phone: string;
    idNumber: string;
    emergencyContact?: string;
  }>) {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (dto.firstName !== undefined) {
      fields.push(`first_name = $${paramIndex++}`);
      values.push(dto.firstName);
    }
    if (dto.lastName !== undefined) {
      fields.push(`last_name = $${paramIndex++}`);
      values.push(dto.lastName);
    }
    if (dto.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(dto.email);
    }
    if (dto.phone !== undefined) {
      fields.push(`phone = $${paramIndex++}`);
      values.push(dto.phone);
    }
    if (dto.idNumber !== undefined) {
      fields.push(`id_number = $${paramIndex++}`);
      values.push(dto.idNumber);
    }
    if (dto.emergencyContact !== undefined) {
      fields.push(`emergency_contact = $${paramIndex++}`);
      values.push(dto.emergencyContact);
    }

    if (fields.length === 0) return this.findOne(id);

    values.push(id);
    const [updated] = await this.dataSource.query(
      `UPDATE guests SET ${fields.join(', ')} WHERE id = $${paramIndex}
       RETURNING id, first_name AS "firstName", last_name AS "lastName", email, phone,
                 id_number AS "idNumber", emergency_contact AS "emergencyContact",
                 created_at AS "createdAt"`,
      values,
    );
    if (!updated) throw new NotFoundException('Guest not found');
    return updated;
  }

  async remove(id: number) {
    const [deleted] = await this.dataSource.query(
      `DELETE FROM guests WHERE id = $1 RETURNING id`,
      [id],
    );
    if (!deleted) throw new NotFoundException('Guest not found');
    return { success: true };
  }

  async getGuestHistory(id: number) {
    await this.findOne(id);

    const [reservations, payments] = await Promise.all([
      this.dataSource.query(
        `SELECT
           res.id,
           r.room_number AS "roomNumber",
           rt.name AS "roomTypeName",
           res.check_in AS "checkIn",
           res.check_out AS "checkOut",
           res.status,
           COALESCE(i.total_amount, 0)::text AS "totalAmount",
           COALESCE(i.paid_amount, 0)::text AS "paidAmount"
         FROM reservations res
         JOIN rooms r ON r.id = res.room_id
         JOIN room_types rt ON rt.id = r.room_type_id
         LEFT JOIN invoices i ON i.reservation_id = res.id
         WHERE res.guest_id = $1
         ORDER BY res.check_in DESC`,
        [id],
      ),
      this.dataSource.query(
        `SELECT
           i.id AS "invoiceId",
           res.id AS "reservationId",
           r.room_number AS "roomNumber",
           i.total_amount::text AS "totalAmount",
           i.paid_amount::text AS "paidAmount",
           i.payment_method AS "paymentMethod",
           i.payment_status AS "paymentStatus",
           res.created_at AS "createdAt"
         FROM invoices i
         JOIN reservations res ON res.id = i.reservation_id
         JOIN rooms r ON r.id = res.room_id
         WHERE res.guest_id = $1
         ORDER BY res.created_at DESC`,
        [id],
      ),
    ]);

    return { reservations, payments };
  }
}