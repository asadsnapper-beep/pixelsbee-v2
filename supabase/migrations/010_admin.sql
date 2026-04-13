-- ─── Add featured flag to photos + articles ──────────────────────────────────
ALTER TABLE photos
  ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE articles
  ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false;

-- ─── Add refund tracking to purchases and print_orders ───────────────────────
ALTER TABLE purchases
  ADD COLUMN IF NOT EXISTS refunded       BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS refund_amount  NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS stripe_refund_id TEXT;

ALTER TABLE print_orders
  ADD COLUMN IF NOT EXISTS refunded       BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS refund_amount  NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS stripe_refund_id TEXT;

-- ─── Platform settings table ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS platform_settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  description TEXT,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Default settings
INSERT INTO platform_settings (key, value, description) VALUES
  ('license_commission_pct', '15', 'Platform commission on license sales (%)'),
  ('print_commission_pct',   '20', 'Platform commission on print order profit (%)'),
  ('project_commission_pct', '15', 'Platform commission on project payments (%)'),
  ('featured_photo_slots',   '8',  'Number of featured photos on homepage'),
  ('featured_article_slots', '3',  'Number of featured articles on homepage'),
  ('auto_approve_photos',    'false', 'Auto-approve photos without admin review'),
  ('max_upload_mb',          '100',  'Maximum photo upload size in MB'),
  ('support_email',          'support@pixelsbee.com', 'Support contact email')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
-- Only service role can read/write settings
CREATE POLICY "settings_deny_all" ON platform_settings FOR ALL USING (false);

-- ─── Admin-callable functions ─────────────────────────────────────────────────
-- Approve photographer
CREATE OR REPLACE FUNCTION approve_photographer(p_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE profiles SET status = 'active' WHERE id = p_id AND role = 'photographer';
END;
$$;

-- Reject / ban photographer
CREATE OR REPLACE FUNCTION set_photographer_status(p_id UUID, p_status TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE profiles SET status = p_status WHERE id = p_id;
END;
$$;
