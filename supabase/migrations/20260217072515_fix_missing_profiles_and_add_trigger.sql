/*
  # Fix Missing Profiles and Add Automatic Profile Creation

  ## Problem
  Users may not have profiles if they signed up before profile creation was implemented,
  or if there was a race condition during signup. This causes check-ins to fail with
  RLS policy violations.

  ## Changes
  1. Create profiles for any auth.users who don't have profiles yet
  2. Add a database trigger to automatically create profiles when new users sign up
  3. This ensures the RLS policies for check_ins will work correctly

  ## Security
  - Uses existing RLS policies on profiles table
  - Trigger function runs with security definer to ensure it has permission
*/

-- First, create profiles for any existing users who don't have profiles
INSERT INTO profiles (id, email, full_name)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', 'Unknown User')
FROM auth.users au
LEFT JOIN profiles p ON au.id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Create a function to automatically create a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Unknown User')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Create a trigger to call the function when a new user is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
