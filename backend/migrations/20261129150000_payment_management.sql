BEGIN;

CREATE TABLE payment_transactions (
  id BIGSERIAL PRIMARY KEY,
  invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  original_transaction_id BIGINT REFERENCES payment_transactions(id),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('PAYMENT', 'REFUND')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
  mode TEXT NOT NULL CHECK (mode IN ('SIMULATED', 'LEGACY_UNVERIFIED')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT payment_transactions_type_status_check CHECK (
    (transaction_type = 'PAYMENT' AND status IN ('PENDING', 'PAID', 'FAILED'))
    OR (transaction_type = 'REFUND' AND status = 'REFUNDED')
  )
);

CREATE INDEX payment_transactions_invoice_created_idx
  ON payment_transactions (invoice_id, created_at DESC);
CREATE INDEX payment_transactions_original_transaction_idx
  ON payment_transactions (original_transaction_id)
  WHERE original_transaction_id IS NOT NULL;

INSERT INTO payment_transactions (
  invoice_id,
  transaction_type,
  amount,
  payment_method,
  status,
  mode,
  note,
  created_at
)
SELECT
  i.id,
  'PAYMENT',
  i.paid_amount,
  COALESCE(i.payment_method, 'LEGACY'),
  'PAID',
  'LEGACY_UNVERIFIED',
  'Imported from the existing invoice balance; provider confirmation is unavailable.',
  COALESCE(i.updated_at, NOW())
FROM invoices i
WHERE i.paid_amount > 0;

COMMIT;
