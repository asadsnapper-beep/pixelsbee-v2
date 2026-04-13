-- ============================================================
-- PixelsBee: Demo accounts for testing
-- Run in Supabase SQL Editor
--
-- Credentials (all three):
--   Password: Demo@123456
--
--   buyer@pixelsbee.com        → Buyer (active)
--   photographer@pixelsbee.com → Photographer (active, approved)
--   admin@pixelsbee.com        → Admin
-- ============================================================

-- pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_buyer_id       UUID := gen_random_uuid();
  v_photographer_id UUID := gen_random_uuid();
  v_admin_id       UUID := gen_random_uuid();
BEGIN

  -- ── 1. Buyer ───────────────────────────────────────────────
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password,
    email_confirmed_at, raw_user_meta_data, raw_app_meta_data,
    aud, role, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    v_buyer_id,
    '00000000-0000-0000-0000-000000000000',
    'buyer@pixelsbee.com',
    crypt('Demo@123456', gen_salt('bf')),
    NOW(),
    '{"full_name": "Alex Rahman", "role": "buyer"}'::jsonb,
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    'authenticated', 'authenticated',
    NOW(), NOW(), '', '', '', ''
  )
  ON CONFLICT (email) DO NOTHING;

  -- ── 2. Photographer ────────────────────────────────────────
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password,
    email_confirmed_at, raw_user_meta_data, raw_app_meta_data,
    aud, role, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    v_photographer_id,
    '00000000-0000-0000-0000-000000000000',
    'photographer@pixelsbee.com',
    crypt('Demo@123456', gen_salt('bf')),
    NOW(),
    '{
      "full_name": "Rafiq Islam",
      "role": "photographer",
      "bio": "Award-winning wildlife photographer from Khulna, Bangladesh. I have spent 10+ years documenting the incredible biodiversity of the Sundarbans and beyond.",
      "location": "Khulna, Bangladesh",
      "portfolio_url": "https://rafiqislam.photography",
      "gear_list": "Canon EOS R5, EF 500mm f/4L IS II, EF 100-400mm f/4.5-5.6L, DJI Mini 3 Pro",
      "species_tags": ["Bengal Tiger", "Spotted Deer", "Irrawaddy Dolphin", "Kingfisher", "Saltwater Crocodile"]
    }'::jsonb,
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    'authenticated', 'authenticated',
    NOW(), NOW(), '', '', '', ''
  )
  ON CONFLICT (email) DO NOTHING;

  -- ── 3. Admin ───────────────────────────────────────────────
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password,
    email_confirmed_at, raw_user_meta_data, raw_app_meta_data,
    aud, role, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    v_admin_id,
    '00000000-0000-0000-0000-000000000000',
    'admin@pixelsbee.com',
    crypt('Demo@123456', gen_salt('bf')),
    NOW(),
    '{"full_name": "PixelsBee Admin"}'::jsonb,
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    'authenticated', 'authenticated',
    NOW(), NOW(), '', '', '', ''
  )
  ON CONFLICT (email) DO NOTHING;

END $$;

-- ── Wait for trigger, then patch profiles ──────────────────

-- Approve the demo photographer (trigger sets status=pending by default)
UPDATE public.profiles
SET
  status        = 'active',
  bio           = 'Award-winning wildlife photographer from Khulna, Bangladesh. I have spent 10+ years documenting the incredible biodiversity of the Sundarbans and beyond.',
  location      = 'Khulna, Bangladesh',
  portfolio_url = 'https://rafiqislam.photography',
  gear_list     = 'Canon EOS R5 · EF 500mm f/4L IS II · EF 100-400mm f/4.5-5.6L · DJI Mini 3 Pro',
  species_tags  = ARRAY['Bengal Tiger', 'Spotted Deer', 'Irrawaddy Dolphin', 'Kingfisher', 'Saltwater Crocodile'],
  awards        = ARRAY[
    'Bangladesh Wildlife Photographer of the Year 2023',
    'National Geographic Expedition Grant 2022',
    'Sundarbans Conservation Photography Award 2021'
  ],
  publications  = ARRAY[
    'National Geographic — "Last Tigers of the Sundarbans" (2023)',
    'BBC Wildlife Magazine — Cover Feature (June 2022)',
    'Dhaka Tribune — "Eyes of the Mangrove" Series (2021)'
  ],
  instagram_url = 'https://instagram.com/rafiqislam.photo',
  twitter_url   = 'https://twitter.com/rafiqislam',
  rating        = 4.9,
  followers_count = 18400,
  total_sales   = 312,
  total_earnings = 28450.00
WHERE id = (SELECT id FROM auth.users WHERE email = 'photographer@pixelsbee.com');

-- Elevate admin account to admin role
UPDATE public.profiles
SET role = 'admin', status = 'active'
WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@pixelsbee.com');

-- Confirm buyer is active
UPDATE public.profiles
SET status = 'active'
WHERE id = (SELECT id FROM auth.users WHERE email = 'buyer@pixelsbee.com');
