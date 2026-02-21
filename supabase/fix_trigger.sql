-- ============================================================
-- FleetFlow — FIX: Trigger for auto-creating profiles
-- Run this in the Supabase SQL Editor to fix signup errors
-- ============================================================

-- Drop the old trigger first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Replace the function with a safer version
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  _role user_role;
  _name TEXT;
BEGIN
  -- Safely extract role with fallback
  BEGIN
    _role := (NEW.raw_user_meta_data->>'role')::user_role;
  EXCEPTION WHEN OTHERS THEN
    _role := 'dispatcher'::user_role;
  END;

  -- Safely extract name
  _name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), NEW.email);

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (NEW.id, NEW.email, _name, _role);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
