/*
  # Add unique constraint for active track check-ins

  ## Changes
  - Add a unique partial index to ensure only one active check-in per track
  - This prevents multiple users from being checked into the same track simultaneously
  
  ## Technical Details
  - Creates a unique index on `track_id` where `checked_out_at IS NULL`
  - This allows multiple historical check-ins for the same track, but only one active check-in
  - The database will reject any insert/update that violates this constraint

  ## Security
  - No changes to RLS policies
  - Maintains all existing security rules
*/

-- Create a unique partial index to ensure only one active check-in per track
-- This prevents two people from being checked into the same track at the same time
CREATE UNIQUE INDEX IF NOT EXISTS idx_check_ins_active_track_unique 
ON check_ins(track_id) 
WHERE checked_out_at IS NULL;
