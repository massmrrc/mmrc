/*
  # Enable Realtime for check_ins Table

  ## Changes
  - Add check_ins table to the realtime publication
  
  ## Why This is Needed
  - The check_ins table was missing from the realtime publication
  - This prevents live updates from working when users check in/out of tracks
  - Adding it to the publication enables instant updates across all connected clients

  ## Security
  - RLS policies are already in place to control who can see what data
  - Realtime respects all existing RLS policies
*/

-- Add check_ins table to realtime publication
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE check_ins;
EXCEPTION
  WHEN duplicate_object THEN
    NULL; -- Table already in publication, ignore error
END $$;
