BEGIN;

ALTER TABLE room_types
  RENAME COLUMN base_price_per_bed TO price_per_night;

ALTER TABLE room_types
  ADD COLUMN bed_count integer NOT NULL DEFAULT 1,
  ADD CONSTRAINT room_types_bed_count_check CHECK (bed_count IN (1, 2));

UPDATE room_types
SET name = 'Single',
    price_per_night = 12.00,
    max_occupancy = 1,
    bed_count = 1
WHERE id = (SELECT room_type_id FROM rooms ORDER BY id LIMIT 1);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM rooms)
     AND NOT EXISTS (
       SELECT 1 FROM rooms r
       JOIN room_types rt ON rt.id = r.room_type_id
       WHERE rt.name = 'Single'
     ) THEN
    RAISE EXCEPTION 'Cannot migrate: the existing room was not assigned the Single room type';
  END IF;
END
$$;

INSERT INTO room_types (name, price_per_night, max_occupancy, bed_count)
SELECT 'Double/Twin', 24.00, 2, 2
WHERE NOT EXISTS (
  SELECT 1 FROM room_types WHERE name = 'Double/Twin'
);

ALTER TABLE rooms
  ADD COLUMN status text NOT NULL DEFAULT 'AVAILABLE',
  ADD CONSTRAINT rooms_status_check CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE'));

UPDATE rooms r
SET status = CASE
  WHEN EXISTS (
    SELECT 1 FROM beds b
    WHERE b.room_id = r.id AND b.status::text = 'OCCUPIED'
  ) THEN 'OCCUPIED'
  WHEN EXISTS (
    SELECT 1 FROM beds b
    WHERE b.room_id = r.id AND b.status::text = 'MAINTENANCE'
  ) THEN 'MAINTENANCE'
  ELSE 'AVAILABLE'
END;

ALTER TABLE bookings ADD COLUMN room_id integer;

UPDATE bookings booking
SET room_id = bed.room_id
FROM beds bed
WHERE bed.id = booking.bed_id;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM bookings WHERE room_id IS NULL) THEN
    RAISE EXCEPTION 'Cannot migrate: at least one booking could not be mapped to a room';
  END IF;
END
$$;

ALTER TABLE bookings
  ALTER COLUMN room_id SET NOT NULL,
  ADD CONSTRAINT bookings_room_id_fkey FOREIGN KEY (room_id) REFERENCES rooms(id);

CREATE INDEX bookings_room_dates_active_idx
  ON bookings (room_id, check_in, check_out)
  WHERE status IN ('CONFIRMED', 'CHECKED_IN');

ALTER TABLE bookings DROP COLUMN bed_id;
DROP TABLE beds;
DROP TYPE IF EXISTS bed_status;

COMMIT;
