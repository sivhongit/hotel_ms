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

// Check enum values
const bookingStatus = await ds.query(`SELECT enumlabel FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'booking_status') ORDER BY enumsortorder`);
console.log('booking_status enum:', bookingStatus);

const roomStatus = await ds.query(`SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'rooms_status_check'`);
console.log('rooms_status_check:', roomStatus);

// Check room table columns
const roomCols = await ds.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'rooms' ORDER BY ordinal_position`);
console.log('rooms columns:', roomCols);

// Check room_types columns
const roomTypeCols = await ds.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'room_types' ORDER BY ordinal_position`);
console.log('room_types columns:', roomTypeCols);

// Check bed_configuration enum
const bedConfig = await ds.query(`SELECT enumlabel FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'bed_configuration') ORDER BY enumsortorder`);
console.log('bed_configuration enum:', bedConfig);

await ds.destroy();