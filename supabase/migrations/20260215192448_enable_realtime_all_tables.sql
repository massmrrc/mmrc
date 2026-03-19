/*
  # Enable Realtime for All Tables

  ## Changes
  - Enable realtime replication for all tables to ensure live updates work properly
  - Enables realtime for: club_check_ins, layouts, tracks, profiles

  ## Notes
  - Realtime must be enabled at the table level for postgres_changes subscriptions to work
  - This ensures users see live updates across all components of the application
*/

-- Enable realtime for all tables
DO $$
BEGIN
  -- Enable realtime for club_check_ins if it exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'club_check_ins') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE club_check_ins;
  END IF;

  -- Enable realtime for layouts
  ALTER PUBLICATION supabase_realtime ADD TABLE layouts;

  -- Enable realtime for tracks
  ALTER PUBLICATION supabase_realtime ADD TABLE tracks;

  -- Enable realtime for profiles (for future use)
  ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
EXCEPTION
  WHEN duplicate_object THEN
    NULL;
END $$;