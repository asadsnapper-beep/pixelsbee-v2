-- ─── Add admin_note to projects ──────────────────────────────────────────────
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS admin_note TEXT;

-- Extend status enum to include 'refunded'
ALTER TABLE projects
  DROP CONSTRAINT IF EXISTS projects_status_check;

ALTER TABLE projects
  ADD CONSTRAINT projects_status_check
    CHECK (status IN ('open','in_progress','completed','cancelled','refunded'));

-- ─── Add stripe_payment_intent_id alias / refunded to print_orders ───────────
-- (already have stripe_payment_intent in print_orders; alias for API route compat)
-- Add rejection_reason to profiles if missing
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
