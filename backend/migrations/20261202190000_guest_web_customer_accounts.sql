BEGIN;

ALTER TABLE users
  ALTER COLUMN role DROP DEFAULT,
  ALTER COLUMN role TYPE text USING role::text;

DO $$
DECLARE
  constraint_name text;
BEGIN
  FOR constraint_name IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'users'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE users DROP CONSTRAINT %I', constraint_name);
  END LOOP;
END
$$;

ALTER TABLE users
  ALTER COLUMN role SET DEFAULT 'STAFF',
  ADD CONSTRAINT users_role_check CHECK (role IN ('ADMIN', 'STAFF', 'CUSTOMER'));

ALTER TABLE guests
  ADD COLUMN user_id integer REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN address text,
  ADD COLUMN city text,
  ADD COLUMN country text,
  ADD COLUMN postal_code text,
  ADD COLUMN preferences jsonb NOT NULL DEFAULT '{"newsletter":true,"smsUpdates":false,"specialOffers":true}'::jsonb;

ALTER TABLE reservations
  ADD COLUMN guest_count integer NOT NULL DEFAULT 1 CHECK (guest_count > 0);

CREATE UNIQUE INDEX guests_user_id_unique_idx
  ON guests (user_id)
  WHERE user_id IS NOT NULL;

COMMIT;
