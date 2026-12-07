import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';

export interface User {
  id: number;
  username: string;
  email: string;
  passwordHash: string;
  role: 'ADMIN' | 'RECEPTIONIST' | 'HOUSEKEEPING' | 'GUEST';
  guestId?: number;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  preferences?: Record<string, boolean>;
}

export type UserSummary = Omit<User, 'passwordHash'>;

export interface LoginActivity {
  id: number;
  userId: number;
  username: string;
  email: string;
  ipAddress: string;
  userAgent: string;
  loggedAt: Date;
}

@Injectable()
export class UsersService {
  constructor(private dataSource: DataSource) { }

  async findByEmail(email: string): Promise<User | null> {
    const [user] = await this.dataSource.query(
      `SELECT u.id, u.username, u.email, u.password_hash AS "passwordHash", u.role,
              g.id AS "guestId", g.first_name AS "firstName", g.last_name AS "lastName",
              g.phone, g.address, g.city, g.country, g.postal_code AS "postalCode",
              g.preferences
       FROM users u
       LEFT JOIN guests g ON g.user_id = u.id
       WHERE u.email = $1`,
      [email],
    );
    return user ?? null;
  }

  async findById(id: number): Promise<User | null> {
    const [user] = await this.dataSource.query(
      `SELECT u.id, u.username, u.email, u.password_hash AS "passwordHash", u.role,
              g.id AS "guestId", g.first_name AS "firstName", g.last_name AS "lastName",
              g.phone, g.address, g.city, g.country, g.postal_code AS "postalCode",
              g.preferences
       FROM users u
       LEFT JOIN guests g ON g.user_id = u.id
       WHERE u.id = $1`,
      [id],
    );
    return user ?? null;
  }

  async updatePasswordHash(userId: number, passwordHash: string): Promise<void> {
    await this.dataSource.query(
      `UPDATE users SET password_hash = $1 WHERE id = $2`,
      [passwordHash, userId],
    );
  }

  async setPassword(userId: number, password: string): Promise<void> {
    const passwordHash = await bcrypt.hash(password, 10);
    await this.updatePasswordHash(userId, passwordHash);
  }

  async create(
    username: string,
    email: string,
    password: string,
    role: 'ADMIN' | 'RECEPTIONIST' | 'HOUSEKEEPING',
  ): Promise<User> {
    const finalUsername = username?.trim() || email.split('@')[0];
    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await this.dataSource.query(
      `INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, password_hash AS "passwordHash", role`,
      [finalUsername, email, passwordHash, role],
    );
    return user;
  }

  async createCustomer(
    username: string,
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    phone: string,
    idNumber: string,
    emergencyContact: string,
  ): Promise<User> {
    const finalUsername = username.trim() || email.split('@')[0];
    const passwordHash = await bcrypt.hash(password, 10);

    return this.dataSource.transaction(async (manager) => {
      const [user] = await manager.query(
        `INSERT INTO users (username, email, password_hash, role)
         VALUES ($1, $2, $3, 'GUEST')
         RETURNING id, username, email, password_hash AS "passwordHash", role`,
        [finalUsername, email, passwordHash],
      );
      const [guest] = await manager.query(
        `INSERT INTO guests (
           user_id, first_name, last_name, email, phone, id_number, emergency_contact
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, first_name AS "firstName", last_name AS "lastName", phone,
                   address, city, country, postal_code AS "postalCode", preferences`,
        [user.id, firstName, lastName, email, phone, idNumber, emergencyContact],
      );

      return {
        ...user,
        guestId: guest.id,
        firstName: guest.firstName,
        lastName: guest.lastName,
        phone: guest.phone,
        address: guest.address,
        city: guest.city,
        country: guest.country,
        postalCode: guest.postalCode,
        preferences: guest.preferences,
      };
    });
  }

  async logLoginActivity(
    userId: number,
    ipAddress: string,
    userAgent: string,
  ): Promise<void> {
    await this.dataSource.query(
      `INSERT INTO user_login_activities (user_id, ip_address, user_agent) VALUES ($1, $2, $3)`,
      [userId, ipAddress, userAgent],
    );
  }

  async getLoginActivities(limit = 100, offset = 0): Promise<LoginActivity[]> {
    const rows = await this.dataSource.query(
      `SELECT
         ula.id,
         ula.user_id AS "userId",
         u.username,
         u.email,
         ula.ip_address AS "ipAddress",
         ula.user_agent AS "userAgent",
         ula.logged_at AS "loggedAt"
       FROM user_login_activities ula
       JOIN users u ON ula.user_id = u.id
       ORDER BY ula.logged_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset],
    );
    return rows;
  }

  async getAllUsers(): Promise<UserSummary[]> {
    const users = await this.dataSource.query(
      `SELECT id, username, email, role FROM users ORDER BY created_at DESC`,
    );
    return users;
  }

  async getUserCount(): Promise<number> {
    const [result] = await this.dataSource.query(`SELECT COUNT(*)::int AS count FROM users`);
    return result.count;
  }

  async getLoginActivityCount(): Promise<number> {
    const [result] = await this.dataSource.query(`SELECT COUNT(*)::int AS count FROM user_login_activities`);
    return result.count;
  }
}