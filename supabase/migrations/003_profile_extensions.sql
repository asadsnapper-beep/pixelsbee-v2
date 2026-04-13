-- ============================================================
-- PixelsBee: Extend profiles table for photographer profiles
-- Run in Supabase SQL Editor
-- ============================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username        TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS cover_url       TEXT,
  ADD COLUMN IF NOT EXISTS followers_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS following_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rating          DECIMAL(3,1) NOT NULL DEFAULT 0.0,
  ADD COLUMN IF NOT EXISTS awards          TEXT[],
  ADD COLUMN IF NOT EXISTS publications    TEXT[],
  ADD COLUMN IF NOT EXISTS instagram_url   TEXT,
  ADD COLUMN IF NOT EXISTS twitter_url     TEXT,
  ADD COLUMN IF NOT EXISTS website_url     TEXT;

-- -------------------------------------------------------
-- Auto-generate unique username from full_name
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_username(p_full_name TEXT, p_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql AS $$
DECLARE
  base_un   TEXT;
  candidate TEXT;
  n         INTEGER := 0;
BEGIN
  base_un := lower(regexp_replace(trim(COALESCE(p_full_name, 'user')), '[^a-zA-Z0-9]+', '', 'g'));
  IF base_un = '' THEN base_un := 'user'; END IF;
  candidate := base_un;
  WHILE EXISTS (
    SELECT 1 FROM public.profiles WHERE username = candidate AND id <> p_user_id
  ) LOOP
    n := n + 1;
    candidate := base_un || n::TEXT;
  END LOOP;
  RETURN candidate;
END;
$$;

-- -------------------------------------------------------
-- Update trigger to also set username on new signup
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  generated_username TEXT;
BEGIN
  generated_username := public.generate_username(
    NEW.raw_user_meta_data->>'full_name',
    NEW.id
  );

  INSERT INTO public.profiles (
    id, full_name, avatar_url, role, status,
    bio, portfolio_url, location, gear_list, species_tags, username
  )
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(NEW.raw_user_meta_data->>'role', 'buyer'),
    CASE
      WHEN NEW.raw_user_meta_data->>'role' = 'photographer' THEN 'pending'
      ELSE 'active'
    END,
    NEW.raw_user_meta_data->>'bio',
    NEW.raw_user_meta_data->>'portfolio_url',
    NEW.raw_user_meta_data->>'location',
    NEW.raw_user_meta_data->>'gear_list',
    CASE
      WHEN NEW.raw_user_meta_data->'species_tags' IS NOT NULL
      THEN ARRAY(SELECT jsonb_array_elements_text(NEW.raw_user_meta_data->'species_tags'))
      ELSE NULL
    END,
    generated_username
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Backfill usernames for existing profiles that don't have one
UPDATE public.profiles
SET username = public.generate_username(COALESCE(full_name, 'user'), id)
WHERE username IS NULL;
