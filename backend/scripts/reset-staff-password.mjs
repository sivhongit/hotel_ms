import bcrypt from 'bcrypt';
import pg from 'pg';

const { Pool } = pg;
const email = process.env.RESET_STAFF_EMAIL?.trim().toLowerCase();
const password = process.env.RESET_STAFF_PASSWORD;

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('Set RESET_STAFF_EMAIL to a valid staff email address.');
}
if (!password || password.length < 8) {
  throw new Error('Set RESET_STAFF_PASSWORD to a password of at least 8 characters.');
}

const pool = new Pool({
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USERNAME ?? 'hong',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_DATABASE ?? 'hostel_ms',
});

try {
  const passwordHash = await bcrypt.hash(password, 10);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [user] } = await client.query(
      `SELECT id, role FROM users WHERE lower(email) = $1 FOR UPDATE`,
      [email],
    );
    if (!user) {
      throw new Error('No account was found for that email.');
    }
    if (!['ADMIN', 'RECEPTIONIST', 'HOUSEKEEPING'].includes(user.role)) {
      throw new Error('Password reset is limited to staff accounts.');
    }

    await client.query(
      `UPDATE users SET password_hash = $1 WHERE id = $2`,
      [passwordHash, user.id],
    );
    await client.query('COMMIT');
    console.log(`Updated the password for the ${user.role} account ${email}.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
