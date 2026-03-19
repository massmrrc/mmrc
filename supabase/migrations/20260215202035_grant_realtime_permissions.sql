/*
  # Grant Realtime Permissions

  ## Changes
  - Grant SELECT permissions to supabase_realtime_admin role for realtime to function
  - Ensure realtime can read from check_ins and club_check_ins tables
  
  ## Why This is Needed
  - The realtime service needs explicit SELECT permissions to broadcast changes
  - This ensures the realtime replication can access and broadcast row changes
  
  ## Security
  - Only grants SELECT (read) permission to realtime service
  - RLS policies still control what data users can see via realtime
*/

-- Grant SELECT to supabase_realtime_admin for check_ins
GRANT SELECT ON check_ins TO supabase_realtime_admin;

-- Grant SELECT to supabase_realtime_admin for club_check_ins  
GRANT SELECT ON club_check_ins TO supabase_realtime_admin;

-- Grant SELECT to supabase_realtime_admin for profiles (needed for joins)
GRANT SELECT ON profiles TO supabase_realtime_admin;
