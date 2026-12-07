BEGIN;

ALTER TABLE users
  ALTER COLUMN role DROP DEFAULT;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

UPDATE users SET role = 'RECEPTIONIST' WHERE role = 'STAFF';
UPDATE users SET role = 'GUEST' WHERE role = 'CUSTOMER';

ALTER TABLE users
  ALTER COLUMN role SET DEFAULT 'RECEPTIONIST',
  ADD CONSTRAINT users_role_check CHECK (
    role IN ('ADMIN', 'RECEPTIONIST', 'HOUSEKEEPING', 'GUEST')
  );

ALTER TABLE room_types DROP CONSTRAINT IF EXISTS room_types_bed_count_check;
ALTER TABLE room_types
  ADD CONSTRAINT room_types_bed_count_check CHECK (bed_count IN (1, 2, 4, 6));

ALTER TABLE rooms
  ADD COLUMN housekeeping_status text NOT NULL DEFAULT 'CLEAN',
  ADD CONSTRAINT rooms_housekeeping_status_check CHECK (
    housekeeping_status IN ('CLEAN', 'DIRTY', 'BEING_CLEANED')
  );

UPDATE payment_transactions
SET status = 'FAILED',
    mode = 'LEGACY_UNVERIFIED',
    note = COALESCE(note, 'Unresolved pre-manual simulation; no payment was verified.')
WHERE mode = 'SIMULATED' AND status = 'PENDING';

UPDATE payment_transactions
SET mode = 'LEGACY_UNVERIFIED'
WHERE mode = 'SIMULATED';

ALTER TABLE payment_transactions DROP CONSTRAINT IF EXISTS payment_transactions_mode_check;
ALTER TABLE payment_transactions
  ADD CONSTRAINT payment_transactions_mode_check CHECK (
    mode IN ('MANUAL', 'LEGACY_UNVERIFIED')
  );

COMMIT;
