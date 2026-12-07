import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

export interface GuestProfileUpdate {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  idNumber?: string;
  emergencyContact?: string;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  preferences?: Record<string, boolean>;
}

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
        address,
        city,
        country,
        postal_code AS "postalCode",
        preferences,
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
                 address, city, country, postal_code AS "postalCode", preferences,
                 created_at AS "createdAt"`,
      [dto.firstName, dto.lastName, dto.email ?? null, dto.phone, dto.idNumber, dto.emergencyContact ?? null],
    );
    return created;
  }

  async findOne(id: number) {
    const [guest] = await this.dataSource.query(
      `SELECT id, first_name AS "firstName", last_name AS "lastName", email, phone,
              id_number AS "idNumber", emergency_contact AS "emergencyContact",
              address, city, country, postal_code AS "postalCode", preferences,
              created_at AS "createdAt"
       FROM guests WHERE id = $1`,
      [id],
    );
    if (!guest) throw new NotFoundException('Guest not found');
    return guest;
  }

  async findByUserId(userId: number) {
    const [guest] = await this.dataSource.query(
      `SELECT id, first_name AS "firstName", last_name AS "lastName", email, phone,
              id_number AS "idNumber", emergency_contact AS "emergencyContact",
              address, city, country, postal_code AS "postalCode", preferences,
              created_at AS "createdAt"
       FROM guests WHERE user_id = $1`,
      [userId],
    );
    if (!guest) throw new NotFoundException('Guest profile not found');
    return guest;
  }

  async update(id: number, dto: GuestProfileUpdate) {
    return this.updateGuest(id, dto, (query, values) => this.dataSource.query(query, values));
  }

  private async updateGuest(
    id: number,
    dto: GuestProfileUpdate,
    query: (sql: string, values?: unknown[]) => Promise<any[]>,
  ) {
    const fields: string[] = [];
    const values: unknown[] = [];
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
    if (dto.address !== undefined) {
      fields.push(`address = $${paramIndex++}`);
      values.push(dto.address);
    }
    if (dto.city !== undefined) {
      fields.push(`city = $${paramIndex++}`);
      values.push(dto.city);
    }
    if (dto.country !== undefined) {
      fields.push(`country = $${paramIndex++}`);
      values.push(dto.country);
    }
    if (dto.postalCode !== undefined) {
      fields.push(`postal_code = $${paramIndex++}`);
      values.push(dto.postalCode);
    }
    if (dto.preferences !== undefined) {
      fields.push(`preferences = $${paramIndex++}`);
      values.push(dto.preferences);
    }

    if (fields.length === 0) {
      const [guest] = await query(
        `SELECT id, first_name AS "firstName", last_name AS "lastName", email, phone,
                id_number AS "idNumber", emergency_contact AS "emergencyContact",
                address, city, country, postal_code AS "postalCode", preferences,
                created_at AS "createdAt"
         FROM guests WHERE id = $1`,
        [id],
      );
      if (!guest) throw new NotFoundException('Guest not found');
      return guest;
    }

    values.push(id);
    const [updated] = await query(
      `UPDATE guests SET ${fields.join(', ')} WHERE id = $${paramIndex}
       RETURNING id, first_name AS "firstName", last_name AS "lastName", email, phone,
                 id_number AS "idNumber", emergency_contact AS "emergencyContact",
                 address, city, country, postal_code AS "postalCode", preferences,
                 created_at AS "createdAt"`,
      values,
    );
    if (!updated) throw new NotFoundException('Guest not found');
    return updated;
  }

  async updateByUserId(userId: number, dto: GuestProfileUpdate) {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      const [guest] = await manager.query(`SELECT id FROM guests WHERE user_id = $1`, [userId]);
      if (!guest) throw new NotFoundException('Guest profile not found');
      const updated = await this.updateGuest(guest.id, dto, (query, values) =>
        manager.query(query, values),
      );
      if (dto.email !== undefined) {
        await manager.query(`UPDATE users SET email = $1 WHERE id = $2`, [dto.email, userId]);
      }
      return updated;
    });
  }

  async remove(id: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('Invalid guest ID');
    }

    return this.dataSource.transaction(async (manager) => {
      const [guest] = await manager.query(
        `SELECT id, user_id AS "userId" FROM guests WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (!guest) throw new NotFoundException('Guest not found');
      if (guest.userId !== null) {
        throw new ConflictException('Cannot delete a guest linked to an online account');
      }

      const [reservation] = await manager.query(
        `SELECT id FROM reservations WHERE guest_id = $1 LIMIT 1`,
        [id],
      );
      if (reservation) {
        throw new ConflictException('Cannot delete a guest with reservation history');
      }

      await manager.query(`DELETE FROM guests WHERE id = $1`, [id]);
      return { success: true };
    });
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