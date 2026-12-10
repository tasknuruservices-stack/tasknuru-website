CREATE TABLE IF NOT EXISTS tasknuru_tracking_orders (
  order_reference TEXT PRIMARY KEY,
  phone_hash TEXT NOT NULL,
  service TEXT NOT NULL,
  status TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasknuru_tracking_events (
  id BIGSERIAL PRIMARY KEY,
  order_reference TEXT NOT NULL REFERENCES tasknuru_tracking_orders(order_reference) ON DELETE CASCADE,
  status TEXT NOT NULL,
  event_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_reference, status, event_at)
);
CREATE INDEX IF NOT EXISTS tasknuru_tracking_events_order_idx ON tasknuru_tracking_events(order_reference, event_at);
