/*
  # Fix Security Issues

  This migration addresses multiple security and performance issues identified in the database audit:

  ## 1. Add Missing Indexes
     - Add index on `check_ins.user_id` (foreign key to profiles)
     - Add index on `scheduled_visits.layout_id` (foreign key to layouts)

  ## 2. Optimize RLS Policies for scheduled_visits
     - Replace `auth.uid()` with `(select auth.uid())` to prevent re-evaluation per row
     - Improves query performance at scale

  ## 3. Fix check_ins RLS Policies
     - Replace overly permissive policies with restrictive ones
     - INSERT: Only allow users to create check-ins for themselves
     - UPDATE: Only allow users to update their own check-ins
     - Removes "always true" security bypass

  ## 4. Fix Function Search Path
     - Set immutable search_path for `update_scheduled_visits_updated_at` function

  ## 5. Remove Unused Indexes
     - Drop `idx_scheduled_visits_date` (not being used)
     - Drop `idx_scheduled_visits_user_id` (not being used)

  Note: The Auth DB Connection Strategy and Leaked Password Protection warnings
  must be addressed through the Supabase Dashboard settings, not via SQL migrations.
*/

-- 1. Add missing indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_check_ins_user_id ON check_ins(user_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_visits_layout_id ON scheduled_visits(layout_id);

-- 2. Drop and recreate scheduled_visits RLS policies with optimized auth.uid() calls
DROP POLICY IF EXISTS "Users can create their own scheduled visits" ON scheduled_visits;
DROP POLICY IF EXISTS "Users can update their own scheduled visits" ON scheduled_visits;
DROP POLICY IF EXISTS "Users can delete their own scheduled visits" ON scheduled_visits;

CREATE POLICY "Users can create their own scheduled visits"
  ON scheduled_visits
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update their own scheduled visits"
  ON scheduled_visits
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can delete their own scheduled visits"
  ON scheduled_visits
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- 3. Fix check_ins RLS policies to be restrictive
DROP POLICY IF EXISTS "Authenticated users can insert check-ins" ON check_ins;
DROP POLICY IF EXISTS "Authenticated users can update check-ins" ON check_ins;

CREATE POLICY "Users can create their own check-ins"
  ON check_ins
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update their own check-ins"
  ON check_ins
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- 4. Fix function search path by recreating with secure search_path
DROP TRIGGER IF EXISTS update_scheduled_visits_updated_at_trigger ON scheduled_visits;
DROP FUNCTION IF EXISTS update_scheduled_visits_updated_at() CASCADE;

CREATE OR REPLACE FUNCTION update_scheduled_visits_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_scheduled_visits_updated_at_trigger
  BEFORE UPDATE ON scheduled_visits
  FOR EACH ROW
  EXECUTE FUNCTION update_scheduled_visits_updated_at();

-- 5. Drop unused indexes
DROP INDEX IF EXISTS idx_scheduled_visits_date;
DROP INDEX IF EXISTS idx_scheduled_visits_user_id;