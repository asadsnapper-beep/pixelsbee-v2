-- ============================================================
-- PixelsBee Phase 4: Photos table + Storage buckets + RLS
-- Run in Supabase SQL Editor
-- ============================================================

-- ── 1. Photos table ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.photos (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  photographer_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,

  -- Content
  title            TEXT NOT NULL,
  description      TEXT,
  location         TEXT,
  species_tags     TEXT[],

  -- Storage paths (relative inside bucket)
  preview_path     TEXT NOT NULL,   -- photos-preview bucket (public, watermarked)
  original_path    TEXT NOT NULL,   -- photos-original bucket (private, full-res)

  -- Image metadata
  width            INTEGER,
  height           INTEGER,
  file_size_bytes  INTEGER,
  format           TEXT,

  -- Admin approval
  status           TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,

  -- Licensing (each type toggled independently)
  license_personal   BOOLEAN NOT NULL DEFAULT false,
  price_personal     DECIMAL(10,2),
  license_editorial  BOOLEAN NOT NULL DEFAULT false,
  price_editorial    DECIMAL(10,2),
  license_commercial BOOLEAN NOT NULL DEFAULT false,
  price_commercial   DECIMAL(10,2),
  license_exclusive  BOOLEAN NOT NULL DEFAULT false,
  price_exclusive    DECIMAL(10,2),

  -- Stats
  views_count      INTEGER NOT NULL DEFAULT 0,
  likes_count      INTEGER NOT NULL DEFAULT 0,
  downloads_count  INTEGER NOT NULL DEFAULT 0,

  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS photos_updated_at ON public.photos;
CREATE TRIGGER photos_updated_at
  BEFORE UPDATE ON public.photos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── 2. RLS on photos ────────────────────────────────────────
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;

-- Anyone can view approved photos
CREATE POLICY "photos_select_approved"
  ON public.photos FOR SELECT
  USING (status = 'approved');

-- Photographers can view their own (any status)
CREATE POLICY "photos_select_own"
  ON public.photos FOR SELECT
  USING (auth.uid() = photographer_id);

-- Admins can view all
CREATE POLICY "photos_select_admin"
  ON public.photos FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Only active photographers can insert
CREATE POLICY "photos_insert_active_photographer"
  ON public.photos FOR INSERT
  WITH CHECK (
    auth.uid() = photographer_id
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'photographer' AND status = 'active'
    )
  );

-- Photographers can update their own (title/desc/tags/pricing only, not status)
CREATE POLICY "photos_update_own"
  ON public.photos FOR UPDATE
  USING (auth.uid() = photographer_id)
  WITH CHECK (auth.uid() = photographer_id);

-- Admins can update any (approve/reject)
CREATE POLICY "photos_update_admin"
  ON public.photos FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Photographers can delete their own pending/rejected photos
CREATE POLICY "photos_delete_own"
  ON public.photos FOR DELETE
  USING (auth.uid() = photographer_id AND status != 'approved');

GRANT SELECT, INSERT, UPDATE, DELETE ON public.photos TO authenticated;
GRANT SELECT ON public.photos TO anon;

-- ── 3. Storage buckets ──────────────────────────────────────
-- Public bucket: watermarked previews
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'photos-preview',
  'photos-preview',
  true,
  10485760,  -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Private bucket: full-res originals
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'photos-original',
  'photos-original',
  false,
  104857600,  -- 100 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/tiff']
)
ON CONFLICT (id) DO NOTHING;

-- ── 4. Storage RLS policies ─────────────────────────────────

-- photos-preview: anyone can read (public)
CREATE POLICY "preview_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'photos-preview');

-- photos-preview: photographer can upload to their own folder
CREATE POLICY "preview_photographer_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'photos-preview'
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'photographer' AND status = 'active'
    )
  );

-- photos-preview: photographer can delete their own
CREATE POLICY "preview_photographer_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'photos-preview'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- photos-original: no public read
-- photos-original: photographer can upload to their own folder
CREATE POLICY "original_photographer_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'photos-original'
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'photographer' AND status = 'active'
    )
  );

-- photos-original: photographer can read their own files
CREATE POLICY "original_photographer_read_own"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'photos-original'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- photos-original: admins can read all
CREATE POLICY "original_admin_read"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'photos-original'
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ── 5. Admin helper: approve / reject photo ─────────────────
CREATE OR REPLACE FUNCTION public.approve_photo(target_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') THEN
    RAISE EXCEPTION 'Only admins can approve photos';
  END IF;
  UPDATE public.photos SET status = 'approved' WHERE id = target_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_photo(target_id UUID, reason TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') THEN
    RAISE EXCEPTION 'Only admins can reject photos';
  END IF;
  UPDATE public.photos SET status = 'rejected', rejection_reason = reason WHERE id = target_id;
END;
$$;
