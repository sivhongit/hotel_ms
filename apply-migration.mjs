import { DataSource } from 'typeorm';
import { readFileSync } from 'fs';

const ds = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'hong',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_DATABASE ?? 'hostel_ms'
});

await ds.initialize();

const sql = readFileSync('./backend/migrations/20261129120000_rename_bookings_to_reservations.sql', 'utf-8');
await ds.query(sql);
console.log('Migration applied successfully');

await ds.destroy();