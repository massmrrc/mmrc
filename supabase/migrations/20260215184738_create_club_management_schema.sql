/*
  # Mass Model Railroad Club Management System

  ## Overview
  This migration creates the database schema for managing club member check-ins,
  train layouts, and track availability.

  ## New Tables
  
  ### `profiles`
  - `id` (uuid, primary key, references auth.users)
  - `email` (text)
  - `full_name` (text)
  - `created_at` (timestamptz)
  
  ### `layouts`
  - `id` (uuid, primary key)
  - `name` (text) - Name of the layout (e.g., "HO Scale Layout", "N Scale Mountain")
  - `description` (text) - Description of the layout
  - `display_order` (integer) - Order to display layouts
  - `created_at` (timestamptz)
  
  ### `tracks`
  - `id` (uuid, primary key)
  - `layout_id` (uuid, references layouts)
  - `track_number` (integer) - Track number within the layout
  - `track_name` (text) - Optional name for the track
  - `created_at` (timestamptz)
  
  ### `check_ins`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users)
  - `layout_id` (uuid, references layouts)
  - `track_id` (uuid, references tracks)
  - `checked_in_at` (timestamptz)
  - `checked_out_at` (timestamptz, nullable)
  
  ## Security
  - Enable RLS on all tables
  - Profiles: Users can read all profiles, update only their own
  - Layouts: All authenticated users can read layouts
  - Tracks: All authenticated users can read tracks
  - Check-ins: Users can read all check-ins, insert their own, update only their own

  ## Notes
  1. Active check-ins are records where `checked_out_at` IS NULL
  2. Track availability is determined by checking for active check-ins
  3. Club occupancy is the count of distinct users with active check-ins
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create layouts table
CREATE TABLE IF NOT EXISTS layouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE layouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read layouts"
  ON layouts FOR SELECT
  TO authenticated
  USING (true);

-- Create tracks table
CREATE TABLE IF NOT EXISTS tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  layout_id uuid NOT NULL REFERENCES layouts(id) ON DELETE CASCADE,
  track_number integer NOT NULL,
  track_name text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  UNIQUE(layout_id, track_number)
);

ALTER TABLE tracks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read tracks"
  ON tracks FOR SELECT
  TO authenticated
  USING (true);

-- Create check_ins table
CREATE TABLE IF NOT EXISTS check_ins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  layout_id uuid NOT NULL REFERENCES layouts(id) ON DELETE CASCADE,
  track_id uuid NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  checked_in_at timestamptz DEFAULT now(),
  checked_out_at timestamptz
);

ALTER TABLE check_ins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read all check-ins"
  ON check_ins FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own check-ins"
  ON check_ins FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own check-ins"
  ON check_ins FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_check_ins_user_id ON check_ins(user_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_layout_id ON check_ins(layout_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_track_id ON check_ins(track_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_active ON check_ins(checked_out_at) WHERE checked_out_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tracks_layout_id ON tracks(layout_id);

-- Insert sample layouts and tracks
INSERT INTO layouts (name, description, display_order) VALUES
  ('HO Scale Main Line', 'Large HO scale layout featuring a realistic mountain railway with multiple elevation changes', 1),
  ('N Scale City', 'Detailed N scale urban layout with downtown district and industrial area', 2),
  ('O Scale Yard', 'Classic O scale freight yard with multiple sidings and switching operations', 3),
  ('Z Scale Alpine', 'Compact Z scale Alpine railway with dramatic scenery', 4)
ON CONFLICT DO NOTHING;

-- Insert sample tracks for each layout (assuming we know the layout IDs)
DO $$
DECLARE
  layout_record RECORD;
BEGIN
  FOR layout_record IN SELECT id, name FROM layouts LOOP
    -- Insert 4 tracks for each layout
    FOR i IN 1..4 LOOP
      INSERT INTO tracks (layout_id, track_number, track_name)
      VALUES (layout_record.id, i, 'Track ' || i)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END LOOP;
END $$;