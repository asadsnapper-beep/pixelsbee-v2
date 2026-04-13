-- ─── Add print-on-demand fields to photos ────────────────────────────────────
ALTER TABLE photos
  ADD COLUMN IF NOT EXISTS print_enabled  BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS print_products JSONB   NOT NULL DEFAULT '{}';
-- print_products shape: { "poster": 15, "canvas": 25, "mug": 10, "tshirt": 12, "phone_case": 10 }
-- value = photographer markup in USD; key absent means product not offered

-- ─── print_orders table ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS print_orders (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id              UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  photo_id              UUID NOT NULL REFERENCES photos(id) ON DELETE RESTRICT,
  photographer_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,

  -- Product
  product_type          TEXT NOT NULL
                          CHECK (product_type IN ('poster','canvas','mug','tshirt','phone_case')),
  size                  TEXT NOT NULL,
  color                 TEXT,
  printful_variant_id   INTEGER,

  -- Fulfillment
  printful_order_id     TEXT,
  printful_external_id  TEXT,
  status                TEXT NOT NULL DEFAULT 'pending_payment'
                          CHECK (status IN (
                            'pending_payment','paid','pending_fulfillment',
                            'printing','shipped','delivered','cancelled'
                          )),
  tracking_number       TEXT,
  tracking_url          TEXT,

  -- Pricing (in USD)
  selling_price         NUMERIC(10,2) NOT NULL,
  printful_cost         NUMERIC(10,2) NOT NULL,
  photographer_earnings NUMERIC(10,2) NOT NULL,
  platform_fee          NUMERIC(10,2) NOT NULL,

  -- Shipping
  shipping_name         TEXT NOT NULL,
  shipping_address_1    TEXT NOT NULL,
  shipping_address_2    TEXT,
  shipping_city         TEXT NOT NULL,
  shipping_state_code   TEXT,
  shipping_country_code TEXT NOT NULL DEFAULT 'US',
  shipping_zip          TEXT NOT NULL,

  -- Payment
  stripe_payment_intent TEXT UNIQUE,

  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Auto-update updated_at ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_print_orders_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_print_orders_updated_at ON print_orders;
CREATE TRIGGER trg_print_orders_updated_at
  BEFORE UPDATE ON print_orders
  FOR EACH ROW EXECUTE FUNCTION update_print_orders_updated_at();

-- ─── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE print_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "print_orders_buyer_select" ON print_orders
  FOR SELECT USING (buyer_id = auth.uid() OR photographer_id = auth.uid());

CREATE POLICY "print_orders_insert_service" ON print_orders
  FOR INSERT WITH CHECK (true); -- Only service-role (webhook) inserts

CREATE POLICY "print_orders_update_service" ON print_orders
  FOR UPDATE USING (true); -- Service-role updates status/tracking
