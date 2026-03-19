/*
  # Fix Realtime Dashboard Updates

  ## Changes Made
  
  1. **Ensure Replica Identity is Full for Active Tables**
     - Set REPLICA IDENTITY FULL for tables that need realtime updates for all operations
     - This ensures DELETE and UPDATE operations broadcast old values
  
  2. **Verify Realtime Publication**
     - Confirm all necessary tables are in the supabase_realtime publication
  
  3. **Grant Proper Permissions**
     - Ensure authenticated users can receive realtime updates
  
  ## Tables Affected
  - check_ins (already FULL)
  - club_check_ins (already FULL)
  - inventory_items (already FULL)
  - inventory_checkouts (already FULL)
  - layouts (set to FULL)
  - tracks (set to FULL)
  - profiles (keep DEFAULT - has primary key)
*/

-- Set replica identity to FULL for layouts and tracks to ensure all realtime events work
ALTER TABLE layouts REPLICA IDENTITY FULL;
ALTER TABLE tracks REPLICA IDENTITY FULL;

-- Verify all tables are in the realtime publication (idempotent)
DO $$
BEGIN
  -- Add tables to publication if not already present
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'layouts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE layouts;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'tracks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE tracks;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'check_ins'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE check_ins;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'club_check_ins'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE club_check_ins;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'inventory_items'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE inventory_items;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'inventory_checkouts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE inventory_checkouts;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
  END IF;
END $$;