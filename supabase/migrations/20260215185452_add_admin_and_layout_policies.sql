/*
  # Add Admin Functionality

  ## Changes
  
  1. Profiles Table
    - Add `is_admin` column (boolean, default false)
  
  2. Security Updates
    - Add policies for admins to update layouts
    - Add policies for admins to insert/update/delete tracks
  
  ## Notes
  - Admins can modify layout names and descriptions
  - Admins can manage tracks for each layout
  - First user to sign up can be made admin manually via SQL
*/

-- Add is_admin column to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_admin boolean DEFAULT false;
  END IF;
END $$;

-- Drop existing layout policies to recreate them with admin access
DROP POLICY IF EXISTS "Authenticated users can read layouts" ON layouts;

-- Recreate layout policies with admin capabilities
CREATE POLICY "Anyone authenticated can read layouts"
  ON layouts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert layouts"
  ON layouts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update layouts"
  ON layouts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can delete layouts"
  ON layouts FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Add track management policies for admins
DROP POLICY IF EXISTS "Authenticated users can read tracks" ON tracks;

CREATE POLICY "Anyone authenticated can read tracks"
  ON tracks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert tracks"
  ON tracks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update tracks"
  ON tracks FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can delete tracks"
  ON tracks FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );