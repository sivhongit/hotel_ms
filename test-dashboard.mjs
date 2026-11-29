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

// Test getRooms query
const rooms = await ds.query(`
  SELECT
    r.id,
    r.room_number AS "roomNumber",
    r.status,
    r.floor,
    rt.name AS "roomTypeName",
    rt.bed_count AS "bedCount",
    rt.price_per_night::text AS "pricePerNight"
  FROM rooms r
  JOIN room_types rt ON rt.id = r.room_type_id
  ORDER BY r.room_number
`);
console.log('rooms:', rooms);

// Test getRoomTypes query
const roomTypes = await ds.query(`
  SELECT
    id,
    name,
    bed_count AS "bedCount",
    max_occupancy AS "maxOccupancy",
    bed_configuration AS "bedConfiguration",
    price_per_night::text AS "pricePerNight",
    description,
    images,
    amenities
  FROM room_types
  ORDER BY bed_count, name
`);
console.log('roomTypes:', roomTypes);

// Test getStats query
const stats = await ds.query(`
  SELECT
    COUNT(*)::int AS "totalRooms",
    COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS "availableRooms",
    COUNT(*) FILTER (WHERE status = 'OCCUPIED')::int AS "occupiedRooms",
    COUNT(*) FILTER (WHERE status = 'RESERVED')::int AS "reservedRooms",
    COUNT(*) FILTER (WHERE status = 'CLEANING')::int AS "cleaningRooms",
    COUNT(*) FILTER (WHERE status = 'MAINTENANCE')::int AS "maintenanceRooms"
  FROM rooms
`);
console.log('stats:', stats);

// Test totalGuests
const guests = await ds.query(`SELECT COUNT(*)::int AS count FROM guests`);
console.log('totalGuests:', guests);

// Test totalRevenue
const revenue = await ds.query(`SELECT COALESCE(SUM(total_amount)::numeric, 0)::text AS total FROM invoices`);
console.log('totalRevenue:', revenue);

// Test totalCollected
const collected = await ds.query(`SELECT COALESCE(SUM(paid_amount)::numeric, 0)::text AS total FROM invoices WHERE payment_status = 'COMPLETED'`);
console.log('totalCollected:', collected);

// Test reservedRooms
const reserved = await ds.query(`
  SELECT COUNT(DISTINCT r.id)::int AS count
  FROM rooms r
  JOIN bookings b ON b.room_id = r.id
  WHERE b.status IN ('PENDING', 'CONFIRMED')
`);
console.log('reservedRooms:', reserved);

// Test todayCheckIns
const checkIns = await ds.query(`
  SELECT COUNT(*)::int AS count
  FROM bookings
  WHERE status = 'CONFIRMED' AND check_in = CURRENT_DATE
`);
console.log('todayCheckIns:', checkIns);

// Test todayCheckOuts
const checkOuts = await ds.query(`
  SELECT COUNT(*)::int AS count
  FROM bookings
  WHERE status = 'CHECKED_IN' AND check_out = CURRENT_DATE
`);
console.log('todayCheckOuts:', checkOuts);

// Test monthlyRevenue
const monthlyRevenue = await ds.query(`
  SELECT
    to_char(date_trunc('month', i.updated_at), 'Mon YYYY') AS period,
    COALESCE(SUM(i.total_amount)::numeric, 0)::text AS "totalInvoiced",
    COALESCE(SUM(i.paid_amount)::numeric, 0)::text AS "totalPaid",
    COALESCE(SUM(i.total_amount - i.paid_amount)::numeric, 0)::text AS outstanding
  FROM invoices i
  WHERE i.updated_at >= (CURRENT_DATE - INTERVAL '12 months')
  GROUP BY date_trunc('month', i.updated_at)
  ORDER BY date_trunc('month', i.updated_at)
`);
console.log('monthlyRevenue:', monthlyRevenue);

// Test reservationTrends
const reservationTrends = await ds.query(`
  SELECT
    to_char(date_trunc('month', b.check_in), 'Mon YYYY') AS period,
    COUNT(*) FILTER (WHERE b.status = 'PENDING')::int AS pending,
    COUNT(*) FILTER (WHERE b.status = 'CONFIRMED')::int AS confirmed,
    COUNT(*) FILTER (WHERE b.status = 'CHECKED_IN')::int AS checkedIn,
    COUNT(*) FILTER (WHERE b.status = 'CHECKED_OUT')::int AS checkedOut,
    COUNT(*) FILTER (WHERE b.status = 'CANCELED')::int AS canceled
  FROM bookings b
  WHERE b.check_in >= (CURRENT_DATE - INTERVAL '12 months')
  GROUP BY date_trunc('month', b.check_in)
  ORDER BY date_trunc('month', b.check_in)
`);
console.log('reservationTrends:', reservationTrends);

// Test roomOccupancy
const roomOccupancy = await ds.query(`
  SELECT
    rt.name AS "roomType",
    COUNT(r.id)::int AS total,
    COUNT(*) FILTER (WHERE r.status = 'AVAILABLE')::int AS available,
    COUNT(*) FILTER (WHERE r.status = 'OCCUPIED')::int AS occupied,
    COUNT(*) FILTER (WHERE r.status = 'RESERVED')::int AS reserved,
    COUNT(*) FILTER (WHERE r.status = 'CLEANING')::int AS cleaning,
    COUNT(*) FILTER (WHERE r.status = 'MAINTENANCE')::int AS maintenance
  FROM rooms r
  JOIN room_types rt ON rt.id = r.room_type_id
  GROUP BY rt.name
  ORDER BY rt.name
`);
console.log('roomOccupancy:', roomOccupancy);

// Test paymentStatistics
const paymentStats = await ds.query(`
  SELECT
    payment_method AS method,
    COUNT(*)::int AS count,
    COALESCE(SUM(paid_amount)::numeric, 0)::text AS total
  FROM invoices
  WHERE payment_status IN ('PARTIAL', 'COMPLETED')
    AND payment_method IS NOT NULL
  GROUP BY payment_method
`);
console.log('paymentStatistics:', paymentStats);

// Test recentBookings
const recentBookings = await ds.query(`
  SELECT
    b.id,
    CONCAT(g.first_name, ' ', g.last_name) AS "guestName",
    r.room_number AS "roomNumber",
    rt.name AS "roomTypeName",
    b.check_in AS "checkIn",
    b.check_out AS "checkOut",
    b.status
  FROM bookings b
  JOIN guests g ON g.id = b.guest_id
  JOIN rooms r ON r.id = b.room_id
  JOIN room_types rt ON rt.id = r.room_type_id
  ORDER BY b.id DESC
  LIMIT 10
`);
console.log('recentBookings:', recentBookings);

// Test recentActivities
const recentActivities = await ds.query(`
  SELECT
    'booking' AS type,
    b.id AS reference_id,
    CONCAT('Booking #', b.id, ' for ', g.first_name, ' ', g.last_name, ' - ', b.status) AS description,
    b.created_at AS "createdAt"
  FROM bookings b
  JOIN guests g ON g.id = b.guest_id
  UNION ALL
  SELECT
    'payment' AS type,
    i.id AS reference_id,
    CONCAT('Payment of $', i.paid_amount, ' for Invoice #', i.id) AS description,
    i.updated_at AS "createdAt"
  FROM invoices i
  WHERE i.paid_amount > 0
  UNION ALL
  SELECT
    'guest' AS type,
    g.id AS reference_id,
    CONCAT('New guest: ', g.first_name, ' ', g.last_name) AS description,
    g.created_at AS "createdAt"
  FROM guests g
  ORDER BY "createdAt" DESC
  LIMIT 10
`);
console.log('recentActivities:', recentActivities);

await ds.destroy();