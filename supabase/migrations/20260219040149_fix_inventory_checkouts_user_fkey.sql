/*
  # Fix inventory_checkouts foreign key relationship
  
  1. Changes
    - Drop the existing foreign key from user_id to auth.users
    - Add a new foreign key from user_id to profiles
    - This allows Supabase's PostgREST to properly join the tables
  
  2. Notes
    - The profiles table has a trigger that creates a profile for every auth.users record
    - So this foreign key relationship will work correctly
*/

-- Drop the existing foreign key to auth.users
ALTER TABLE inventory_checkouts 
  DROP CONSTRAINT IF EXISTS inventory_checkouts_user_id_fkey;

-- Add foreign key to profiles instead
ALTER TABLE inventory_checkouts 
  ADD CONSTRAINT inventory_checkouts_user_id_fkey 
  FOREIGN KEY (user_id) 
  REFERENCES profiles(id) 
  ON DELETE CASCADE;
