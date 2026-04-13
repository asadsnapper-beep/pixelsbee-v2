-- ============================================================
-- PixelsBee: profiles table + RLS policies
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- ============================================================

-- 1. Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name       TEXT,
  avatar_url      TEXT,
  role            TEXT NOT NULL DEFAULT 'buyer'
                    CHECK (role IN ('buyer', 'photographer', 'admin')),
  status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'pending', 'banned')),
  bio             TEXT,
  location        TEXT,
  species_tags    TEXT[],
  gear_list       TEXT,
  portfolio_url   TEXT,
  total_sales     INTEGER NOT NULL DEFAULT 0,
  total_earnings  DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies

-- Anyone (including anon) can read all profiles (public portfolios)
CREATE POLICY "profiles_select_public"
  ON public.profiles FOR SELECT
  USING (true);

-- Authenticated users can insert their own profile only
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Users can update only their own profile
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Admins can update any profile (e.g. approve photographers)
CREATE POLICY "profiles_update_admin"
  ON public.profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- 4. Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;

-- ============================================================
-- Helper function: approve a photographer (call as admin)
-- Usage: SELECT approve_photographer('<user-uuid>');
-- ============================================================
CREATE OR REPLACE FUNCTION public.approve_photographer(target_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Caller must be admin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Only admins can approve photographers';
  END IF;

  UPDATE public.profiles
  SET status = 'active'
  WHERE id = target_id AND role = 'photographer';
END;
$$;
