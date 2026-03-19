/*
  # Fix Realtime for club_check_ins Table
  
  1. Changes
    - Drop and recreate the realtime publication to ensure club_check_ins is properly included
    - Grant proper permissions to ensure all authenticated users can receive realtime updates
    - Ensure replica identity is set correctly
  
  2. Security
    - Only SELECT permissions are needed for realtime
    - RLS policies already protect data access
*/

-- Ensure replica identity is set to full for club_check_ins
ALTER TABLE club_check_ins REPLICA IDENTITY FULL;

-- Drop the existing publication and recreate it to ensure proper configuration
DROP PUBLICATION IF EXISTS supabase_realtime;

CREATE PUBLICATION supabase_realtime FOR TABLE 
  check_ins,
  club_check_ins,
  layouts,
  tracks,
  profiles,
  inventory_items,
  inventory_checkouts,
  scheduled_visits;

-- Grant SELECT to anon and authenticated for realtime to work
GRANT SELECT ON club_check_ins TO anon;
GRANT SELECT ON club_check_ins TO authenticated;
GRANT SELECT ON check_ins TO anon;
GRANT SELECT ON check_ins TO authenticated;
