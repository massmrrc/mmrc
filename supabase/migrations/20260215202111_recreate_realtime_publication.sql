/*
  # Recreate Realtime Publication

  ## Changes
  - Drop and recreate the supabase_realtime publication to ensure clean configuration
  - Add all necessary tables in one go
  
  ## Why This is Needed
  - Sometimes incremental adds to publications can cause issues
  - A clean recreation ensures all tables are properly configured for realtime
  
  ## Impact
  - This will temporarily interrupt realtime subscriptions (they will reconnect automatically)
  - Ensures proper configuration going forward
*/

-- Drop the existing publication
DROP PUBLICATION IF EXISTS supabase_realtime;

-- Recreate it with all our tables
CREATE PUBLICATION supabase_realtime FOR TABLE 
  check_ins,
  club_check_ins,
  layouts,
  tracks,
  profiles;

-- Ensure replica identity is still FULL for critical tables
ALTER TABLE check_ins REPLICA IDENTITY FULL;
ALTER TABLE club_check_ins REPLICA IDENTITY FULL;

-- Grant necessary permissions
GRANT SELECT ON check_ins TO supabase_realtime_admin;
GRANT SELECT ON club_check_ins TO supabase_realtime_admin;
GRANT SELECT ON layouts TO supabase_realtime_admin;
GRANT SELECT ON tracks TO supabase_realtime_admin;
GRANT SELECT ON profiles TO supabase_realtime_admin;
