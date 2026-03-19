/*
  # Add Foreign Key to Profiles for Scheduled Visits

  1. Changes
    - Drop existing foreign key constraint from scheduled_visits.user_id to auth.users
    - Add new foreign key constraint from scheduled_visits.user_id to profiles.id
    - This enables proper join syntax when querying scheduled visits with profile information
  
  2. Security
    - No changes to RLS policies
*/

-- Drop the existing foreign key to auth.users if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'scheduled_visits_user_id_fkey' 
    AND table_name = 'scheduled_visits'
  ) THEN
    ALTER TABLE scheduled_visits DROP CONSTRAINT scheduled_visits_user_id_fkey;
  END IF;
END $$;

-- Add foreign key to profiles instead
ALTER TABLE scheduled_visits 
  ADD CONSTRAINT scheduled_visits_user_id_fkey 
  FOREIGN KEY (user_id) 
  REFERENCES profiles(id) 
  ON DELETE CASCADE;
