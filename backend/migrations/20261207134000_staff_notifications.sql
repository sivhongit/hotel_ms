BEGIN;

CREATE TABLE staff_notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (
    type IN (
      'NEW_RESERVATION',
      'RESERVATION_CANCELLED',
      'TODAYS_ARRIVAL',
      'TODAYS_DEPARTURE',
      'UNPAID_BALANCE',
      'HOUSEKEEPING'
    )
  ),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('RESERVATION', 'ROOM', 'INVOICE')),
  entity_id INTEGER NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

CREATE INDEX staff_notifications_user_created_idx
  ON staff_notifications (user_id, created_at DESC);
CREATE INDEX staff_notifications_unread_idx
  ON staff_notifications (user_id, created_at DESC)
  WHERE read_at IS NULL;

COMMIT;
