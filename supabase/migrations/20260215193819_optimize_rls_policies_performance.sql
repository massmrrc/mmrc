/*
  # Optimize RLS Policies for Performance

  ## Overview
  This migration optimizes Row Level Security (RLS) policies to improve query performance
  by preventing re-evaluation of auth functions for each row. By wrapping auth.uid() in
  a SELECT subquery, the authentication check is evaluated once per query instead of
  once per row.

  ## Changes Made
  
  ### 1. Profiles Table Policies
  - Drop and recreate "Users can insert own profile" policy
  - Drop and recreate "Users can update own profile" policy
  
  ### 2. Check-ins Table Policies
  - Drop and recreate "Users can insert own check-ins" policy
  - Drop and recreate "Users can update own check-ins" policy
  
  ### 3. Layouts Table Policies (Admin)
  - Drop and recreate "Admins can insert layouts" policy
  - Drop and recreate "Admins can update layouts" policy
  - Drop and recreate "Admins can delete layouts" policy
  
  ### 4. Tracks Table Policies (Admin)
  - Drop and recreate "Admins can insert tracks" policy
  - Drop and recreate "Admins can update tracks" policy
  - Drop and recreate "Admins can delete tracks" policy
  
  ### 5. Club Check-ins Table Policies
  - Drop and recreate "Users can create own club check-in" policy
  - Drop and recreate "Users can update own club check-in" policy
  - Drop and recreate "Users can delete own club check-in" policy

  ## Performance Impact
  - Significantly improves query performance at scale
  - Reduces CPU usage by avoiding redundant auth function calls
  - Maintains identical security guarantees
*/

-- Profiles Table Policies
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- Check-ins Table Policies
DROP POLICY IF EXISTS "Users can insert own check-ins" ON check_ins;
CREATE POLICY "Users can insert own check-ins"
  ON check_ins
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own check-ins" ON check_ins;
CREATE POLICY "Users can update own check-ins"
  ON check_ins
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Layouts Table Policies (Admin)
DROP POLICY IF EXISTS "Admins can insert layouts" ON layouts;
CREATE POLICY "Admins can insert layouts"
  ON layouts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update layouts" ON layouts;
CREATE POLICY "Admins can update layouts"
  ON layouts
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete layouts" ON layouts;
CREATE POLICY "Admins can delete layouts"
  ON layouts
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

-- Tracks Table Policies (Admin)
DROP POLICY IF EXISTS "Admins can insert tracks" ON tracks;
CREATE POLICY "Admins can insert tracks"
  ON tracks
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update tracks" ON tracks;
CREATE POLICY "Admins can update tracks"
  ON tracks
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete tracks" ON tracks;
CREATE POLICY "Admins can delete tracks"
  ON tracks
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

-- Club Check-ins Table Policies
DROP POLICY IF EXISTS "Users can create own club check-in" ON club_check_ins;
CREATE POLICY "Users can create own club check-in"
  ON club_check_ins
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own club check-in" ON club_check_ins;
CREATE POLICY "Users can update own club check-in"
  ON club_check_ins
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own club check-in" ON club_check_ins;
CREATE POLICY "Users can delete own club check-in"
  ON club_check_ins
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);
