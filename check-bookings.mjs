import { DataSource } from 'typeorm';

const ds = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'hong',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_DATABASE ?? 'hostel_ms'
});

await ds.initialize();

const bookingCols = await ds.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'bookings' ORDER BY ordinal_position`);
console.log('bookings columns:', bookingCols);

const guestCols = await ds.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'guests' ORDER BY ordinal_position`);
console.log('guests columns:', guestCols);

await ds.destroy();