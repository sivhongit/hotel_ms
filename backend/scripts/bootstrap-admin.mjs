import bcrypt from 'bcrypt';
import pg from 'pg';

const { Pool } = pg;
const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
const username = process.env.BOOTSTRAP_ADMIN_USERNAME?.trim() || email?.split('@')[0];

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('Set BOOTSTRAP_ADMIN_EMAIL to a valid email address.');
}
if (!password || password.length < 8) {
  throw new Error('Set BOOTSTRAP_ADMIN_PASSWORD to a password of at least 8 characters.');
}
if (!username) {
  throw new Error('Set BOOTSTRAP_ADMIN_USERNAME or use an email with a username part.');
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
    await client.query('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE');
    const { rows: [existing] } = await client.query(
      `SELECT
         EXISTS (SELECT 1 FROM users WHERE role = 'ADMIN') AS admin_exists,
         EXISTS (SELECT 1 FROM users WHERE lower(email) = $1) AS email_exists`,
      [email],
    );
    if (existing.admin_exists) {
      throw new Error('An administrator already exists; bootstrap is disabled.');
    }
    if (existing.email_exists) {
      throw new Error('That email is already in use; choose a different admin email.');
    }

    await client.query(
      `INSERT INTO users (username, email, password_hash, role)
       VALUES ($1, $2, $3, 'ADMIN')`,
      [username, email, passwordHash],
    );
    await client.query('COMMIT');
    console.log(`Created the initial administrator account for ${email}.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
