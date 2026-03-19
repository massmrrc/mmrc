/*
  # Add club check-ins table

  ## Overview
  Creates a new table to track when members are physically present at the club.
  This is separate from track check-ins - members must first check in to the club,
  then they can optionally check in to a specific track.

  ## New Tables
  - `club_check_ins`
    - `id` (uuid, primary key) - Unique identifier for each club check-in
    - `user_id` (uuid, foreign key) - References the user who checked in
    - `checked_in_at` (timestamptz) - When the user checked in to the club
    - `checked_out_at` (timestamptz, nullable) - When the user checked out (null = still at club)
    - `created_at` (timestamptz) - Record creation timestamp

  ## Constraints
  - Only one active club check-in per user at a time (unique constraint)
  - Users cannot have multiple simultaneous club check-ins

  ## Security
  - Enable RLS on `club_check_ins` table
  - Users can view all club check-ins (to see who's at the club)
  - Users can only create check-ins for themselves
  - Users can only update their own check-ins
  - Users can only delete their own check-ins
*/

-- Create club_check_ins table
CREATE TABLE IF NOT EXISTS club_check_ins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  checked_in_at timestamptz DEFAULT now() NOT NULL,
  checked_out_at timestamptz,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create unique index to ensure only one active club check-in per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_club_check_ins_active_user_unique 
ON club_check_ins(user_id) 
WHERE checked_out_at IS NULL;

-- Enable RLS
ALTER TABLE club_check_ins ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view all club check-ins (see who's at the club)
CREATE POLICY "Anyone can view club check-ins"
  ON club_check_ins
  FOR SELECT
  TO authenticated
  USING (true);

-- Users can only create their own club check-ins
CREATE POLICY "Users can create own club check-in"
  ON club_check_ins
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can only update their own club check-ins
CREATE POLICY "Users can update own club check-in"
  ON club_check_ins
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can only delete their own club check-ins
CREATE POLICY "Users can delete own club check-in"
  ON club_check_ins
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
