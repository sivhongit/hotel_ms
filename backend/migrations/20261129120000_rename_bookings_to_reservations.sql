-- Rename bookings table to reservations
ALTER TABLE bookings RENAME TO reservations;

-- Rename related sequences and indexes
ALTER SEQUENCE IF EXISTS bookings_id_seq RENAME TO reservations_id_seq;
ALTER INDEX IF EXISTS bookings_pkey RENAME TO reservations_pkey;

-- Rename foreign key constraints referencing bookings
ALTER TABLE invoices RENAME CONSTRAINT invoices_booking_id_fkey TO invoices_reservation_id_fkey;

-- Rename columns referencing bookings
ALTER TABLE invoices RENAME COLUMN booking_id TO reservation_id;

-- Rename any remaining indexes on the old column names
ALTER INDEX IF EXISTS idx_invoices_booking_id RENAME TO idx_invoices_reservation_id;