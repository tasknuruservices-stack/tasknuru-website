CREATE TABLE IF NOT EXISTS tasknuru_tracking_orders (
  reference TEXT PRIMARY KEY,
  phone_hash TEXT NOT NULL,
  service TEXT NOT NULL,
  status TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS tasknuru_tracking_orders_phone_hash_idx
  ON tasknuru_tracking_orders (phone_hash);

CREATE TABLE IF NOT EXISTS tasknuru_tracking_history (
  event_id TEXT PRIMARY KEY,
  order_reference TEXT NOT NULL REFERENCES tasknuru_tracking_orders(reference) ON DELETE CASCADE,
  action TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tasknuru_tracking_history_order_idx
  ON tasknuru_tracking_history (order_reference, created_at);
