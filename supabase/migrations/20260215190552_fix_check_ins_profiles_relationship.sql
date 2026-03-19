/*
  # Fix check_ins to profiles relationship

  ## Changes
  - Drop the existing foreign key from check_ins.user_id to auth.users
  - Add a new foreign key from check_ins.user_id to profiles.id
  - This enables proper joins between check_ins and profiles tables

  ## Security
  - No changes to RLS policies
  - Maintains all existing security rules
*/

-- First, ensure all users in check_ins have profiles
-- This creates profiles for any users that don't have one yet
INSERT INTO profiles (id, email, full_name)
SELECT DISTINCT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', au.email)
FROM auth.users au
WHERE NOT EXISTS (
  SELECT 1 FROM profiles p WHERE p.id = au.id
)
ON CONFLICT (id) DO NOTHING;

-- Drop the old constraint if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'check_ins_user_id_fkey' 
    AND table_name = 'check_ins'
  ) THEN
    ALTER TABLE check_ins DROP CONSTRAINT check_ins_user_id_fkey;
  END IF;
END $$;

-- Add the new foreign key to profiles
ALTER TABLE check_ins 
ADD CONSTRAINT check_ins_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES profiles(id) 
ON DELETE CASCADE;
