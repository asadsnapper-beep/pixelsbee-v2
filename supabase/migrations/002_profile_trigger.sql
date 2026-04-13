-- ============================================================
-- Trigger: auto-create profile row when a new auth user signs up.
-- Runs as SECURITY DEFINER so it bypasses RLS.
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    full_name,
    avatar_url,
    role,
    status,
    bio,
    portfolio_url,
    location,
    gear_list,
    species_tags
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
      THEN ARRAY(
        SELECT jsonb_array_elements_text(NEW.raw_user_meta_data->'species_tags')
      )
      ELSE NULL
    END
  )
  ON CONFLICT (id) DO NOTHING;  -- safe for OAuth users already handled in callback

  RETURN NEW;
END;
$$;

-- Drop if exists, then recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
