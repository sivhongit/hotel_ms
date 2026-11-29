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

// Test getOverview
const overview = await ds.query(`
  SELECT
     COUNT(*)::int AS total,
     COUNT(*) FILTER (WHERE status = 'CONFIRMED')::int AS confirmed,
     COUNT(*) FILTER (WHERE status = 'CHECKED_IN')::int AS "checkedIn",
     COUNT(*) FILTER (WHERE status = 'CHECKED_OUT')::int AS "checkedOut",
     COUNT(*) FILTER (WHERE status = 'CANCELED')::int AS canceled
   FROM bookings
   WHERE check_in BETWEEN $1::date AND $2::date
`, ['2026-11-01', '2026-11-28']);
console.log('overview bookings:', overview);

// Test room stats
const roomStats = await ds.query(`
  SELECT
    COUNT(*)::int AS total,
    COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS available,
    COUNT(*) FILTER (WHERE status = 'OCCUPIED')::int AS occupied,
    COUNT(*) FILTER (WHERE status = 'MAINTENANCE')::int AS maintenance
  FROM rooms
`);
console.log('roomStats:', roomStats);

// Test invoice stats
const invoiceStats = await ds.query(`
  SELECT
     COUNT(i.id)::int AS count,
     COALESCE(SUM(i.total_amount), 0)::text AS "totalAmount",
     COALESCE(SUM(i.paid_amount), 0)::text AS "paidAmount",
     COALESCE(SUM(i.total_amount - i.paid_amount), 0)::text AS "outstandingAmount",
     COUNT(i.id) FILTER (WHERE i.payment_status = 'PENDING')::int AS pending,
     COUNT(i.id) FILTER (WHERE i.payment_status = 'PARTIAL')::int AS partial,
     COUNT(i.id) FILTER (WHERE i.payment_status = 'COMPLETED')::int AS completed
   FROM invoices i
   JOIN bookings b ON b.id = i.booking_id
   WHERE b.check_in BETWEEN $1::date AND $2::date
`, ['2026-11-01', '2026-11-28']);
console.log('invoiceStats:', invoiceStats);

// Test revenue trends daily
const dailyRevenue = await ds.query(`
  SELECT
    to_char(b.created_at, 'YYYY-MM-DD') AS period,
    COALESCE(SUM(i.total_amount), 0)::text AS "totalAmount",
    COALESCE(SUM(i.paid_amount), 0)::text AS "paidAmount",
    COALESCE(SUM(i.total_amount - i.paid_amount), 0)::text AS "outstandingAmount",
    COUNT(i.id)::int AS count
  FROM invoices i
  JOIN bookings b ON b.id = i.booking_id
  WHERE b.created_at >= (now() - interval '30 days')::timestamp
  GROUP BY to_char(b.created_at, 'YYYY-MM-DD')
  ORDER BY period ASC
`);
console.log('dailyRevenue:', dailyRevenue);

// Test revenue trends monthly
const monthlyRevenue = await ds.query(`
  SELECT
    to_char(b.created_at, 'YYYY-MM') AS period,
    COALESCE(SUM(i.total_amount), 0)::text AS "totalAmount",
    COALESCE(SUM(i.paid_amount), 0)::text AS "paidAmount",
    COALESCE(SUM(i.total_amount - i.paid_amount), 0)::text AS "outstandingAmount",
    COUNT(i.id)::int AS count
  FROM invoices i
  JOIN bookings b ON b.id = i.booking_id
  WHERE b.created_at >= (now() - interval '12 months')::timestamp
  GROUP BY to_char(b.created_at, 'YYYY-MM')
  ORDER BY period ASC
`);
console.log('monthlyRevenue:', monthlyRevenue);

await ds.destroy();