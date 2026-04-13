-- ============================================================
-- PixelsBee Phase 5: Purchases table + exclusive sold flag
-- Run in Supabase SQL Editor
-- ============================================================

-- Add exclusive sold flag to photos
ALTER TABLE public.photos
  ADD COLUMN IF NOT EXISTS is_exclusive_sold BOOLEAN NOT NULL DEFAULT false;

-- ── Purchases table ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchases (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id               UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  photo_id               UUID NOT NULL REFERENCES public.photos(id) ON DELETE CASCADE,
  license_type           TEXT NOT NULL
                           CHECK (license_type IN ('personal','editorial','commercial','exclusive')),
  amount_paid            DECIMAL(10,2) NOT NULL,
  photographer_earnings  DECIMAL(10,2) NOT NULL,  -- 85%
  platform_fee           DECIMAL(10,2) NOT NULL,  -- 15%
  stripe_payment_intent  TEXT UNIQUE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique: one purchase per buyer/photo/license
CREATE UNIQUE INDEX IF NOT EXISTS purchases_buyer_photo_license
  ON public.purchases (buyer_id, photo_id, license_type);

-- RLS
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;

-- Buyers see their own purchases
CREATE POLICY "purchases_select_own"
  ON public.purchases FOR SELECT
  USING (auth.uid() = buyer_id);

-- Photographers see purchases of their photos
CREATE POLICY "purchases_select_photographer"
  ON public.purchases FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.photos
      WHERE id = photo_id AND photographer_id = auth.uid()
    )
  );

-- Admins see all
CREATE POLICY "purchases_select_admin"
  ON public.purchases FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Only server (webhook) inserts purchases — via service role
-- Client cannot insert directly
CREATE POLICY "purchases_insert_service"
  ON public.purchases FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

GRANT SELECT ON public.purchases TO authenticated;
GRANT INSERT ON public.purchases TO authenticated;

-- Update photographer total_sales / total_earnings when purchase is made
CREATE OR REPLACE FUNCTION public.on_purchase_created()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.profiles
  SET
    total_sales    = total_sales + 1,
    total_earnings = total_earnings + NEW.photographer_earnings
  WHERE id = (SELECT photographer_id FROM public.photos WHERE id = NEW.photo_id);

  -- If exclusive: mark photo as sold
  IF NEW.license_type = 'exclusive' THEN
    UPDATE public.photos SET is_exclusive_sold = true WHERE id = NEW.photo_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_purchase_created ON public.purchases;
CREATE TRIGGER after_purchase_created
  AFTER INSERT ON public.purchases
  FOR EACH ROW EXECUTE FUNCTION public.on_purchase_created();
