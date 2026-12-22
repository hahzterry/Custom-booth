-- Preserves all existing rows. Run with a backup and test on a D1 copy first.
-- D1 wraps migrations in a transaction. No BEGIN or foreign_keys=OFF.
PRAGMA defer_foreign_keys = ON;

CREATE TABLE checkout_requests_new (
  id TEXT PRIMARY KEY NOT NULL,
  idempotency_key_hash TEXT NOT NULL UNIQUE,
  request_fingerprint TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('ONE_EVENT','PERSONAL_6_MONTH','PERSONAL_12_MONTH','FOUNDING_LIFETIME','BUSINESS')),
  email_normalized TEXT,
  stripe_price_id TEXT NOT NULL,
  stripe_checkout_session_id TEXT UNIQUE,
  stripe_checkout_url TEXT,
  stripe_checkout_expires_at TEXT,
  founding_reservation_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('creating','ready','completed','expired','failed')),
  last_error_code TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
INSERT INTO checkout_requests_new SELECT id,idempotency_key_hash,request_fingerprint,plan,email_normalized,stripe_price_id,stripe_checkout_session_id,stripe_checkout_url,stripe_checkout_expires_at,founding_reservation_id,status,last_error_code,created_at,updated_at FROM checkout_requests;

CREATE TABLE founding_reservations_new (
  id TEXT PRIMARY KEY,
  checkout_request_id TEXT NOT NULL UNIQUE REFERENCES checkout_requests_new(id),
  stripe_checkout_session_id TEXT UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('reserved','checkout_created','converted','released')),
  reserved_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  converted_at TEXT
);
INSERT INTO founding_reservations_new SELECT id,checkout_request_id,stripe_checkout_session_id,status,reserved_at,expires_at,converted_at FROM founding_reservations;

CREATE TABLE purchases_new (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  stripe_checkout_session_id TEXT NOT NULL UNIQUE,
  stripe_payment_intent_id TEXT UNIQUE,
  stripe_price_id TEXT,
  plan TEXT NOT NULL CHECK (plan IN ('ONE_EVENT','PERSONAL_6_MONTH','PERSONAL_12_MONTH','FOUNDING_LIFETIME','BUSINESS')),
  amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
  currency TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('paid','refunded','disputed')),
  last_stripe_event_created INTEGER NOT NULL,
  paid_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
INSERT INTO purchases_new SELECT id,customer_id,stripe_checkout_session_id,stripe_payment_intent_id,stripe_price_id,plan,amount_minor,currency,status,last_stripe_event_created,paid_at,created_at,updated_at FROM purchases;

CREATE TABLE entitlements_new (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  purchase_id TEXT NOT NULL UNIQUE REFERENCES purchases_new(id),
  plan TEXT NOT NULL CHECK (plan IN ('ONE_EVENT','PERSONAL_6_MONTH','PERSONAL_12_MONTH','FOUNDING_LIFETIME','BUSINESS')),
  starts_at TEXT NOT NULL,
  expires_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL,
  CHECK ((plan IN ('ONE_EVENT','BUSINESS') OR (plan = 'FOUNDING_LIFETIME' AND expires_at IS NULL))
      OR (plan IN ('PERSONAL_6_MONTH','PERSONAL_12_MONTH') AND expires_at IS NOT NULL))
);
INSERT INTO entitlements_new SELECT id,customer_id,purchase_id,plan,starts_at,expires_at,revoked_at,created_at FROM entitlements;

DROP TRIGGER IF EXISTS purchases_founding_limit;
DROP TRIGGER IF EXISTS purchases_founding_requires_reservation;
DROP TABLE entitlements;
DROP TABLE purchases;
DROP TABLE founding_reservations;
DROP TABLE checkout_requests;
ALTER TABLE checkout_requests_new RENAME TO checkout_requests;
ALTER TABLE founding_reservations_new RENAME TO founding_reservations;
ALTER TABLE purchases_new RENAME TO purchases;
ALTER TABLE entitlements_new RENAME TO entitlements;

CREATE INDEX founding_reservations_capacity_idx ON founding_reservations(status, expires_at);
CREATE INDEX purchases_customer_idx ON purchases(customer_id,status);
CREATE INDEX purchases_founding_count_idx ON purchases(plan,status);
CREATE INDEX entitlements_active_customer_idx ON entitlements(customer_id,revoked_at,expires_at);

-- Every sale (including later refunds) counts against the 500 founding slots.
CREATE TRIGGER purchases_founding_limit
BEFORE INSERT ON purchases
WHEN NEW.plan='FOUNDING_LIFETIME'
  AND NOT EXISTS (SELECT 1 FROM purchases WHERE stripe_checkout_session_id=NEW.stripe_checkout_session_id)
  AND (SELECT COUNT(*) FROM purchases WHERE plan='FOUNDING_LIFETIME') >= 500
BEGIN SELECT RAISE(ABORT,'founding_limit_reached'); END;

CREATE TRIGGER purchases_founding_requires_reservation
BEFORE INSERT ON purchases
WHEN NEW.plan='FOUNDING_LIFETIME'
  AND NOT EXISTS (SELECT 1 FROM purchases WHERE stripe_checkout_session_id=NEW.stripe_checkout_session_id)
  AND NOT EXISTS (
    SELECT 1 FROM checkout_requests cr JOIN founding_reservations fr ON fr.checkout_request_id=cr.id
     WHERE cr.stripe_checkout_session_id=NEW.stripe_checkout_session_id
       AND fr.stripe_checkout_session_id=NEW.stripe_checkout_session_id
       AND fr.status IN ('checkout_created','converted')
  )
BEGIN SELECT RAISE(ABORT,'founding_reservation_required'); END;

-- One purchase can be assigned to exactly one paid event. The clock starts
-- on deliberate activation, not on purchase.
CREATE TABLE paid_event_activations (
  purchase_id TEXT PRIMARY KEY REFERENCES purchases(id),
  customer_id TEXT NOT NULL REFERENCES customers(id),
  event_id TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('ONE_EVENT','BUSINESS')),
  activated_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  UNIQUE(customer_id,plan,event_id)
);
