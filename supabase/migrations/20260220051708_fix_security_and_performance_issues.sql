/*
  # Fix Security and Performance Issues

  ## Changes Made

  ### 1. Add Missing Indexes for Foreign Keys
  - Add index on `check_ins.user_id`
  - Add index on `inventory_checkouts.checked_out_by_admin`
  - Add index on `inventory_checkouts.returned_by_admin`
  - Add index on `scheduled_visits.layout_id`

  ### 2. Optimize RLS Policies (Auth Function Initialization)
  Replace `auth.uid()` with `(select auth.uid())` to prevent re-evaluation for each row:
  - All inventory_items policies
  - All inventory_checkouts policies
  - profiles admin update policy

  ### 3. Remove Unused Index
  - Drop `idx_scheduled_visits_user_id` (not being used)

  ### 4. Consolidate Duplicate Permissive Policies
  - Merge check_ins INSERT policies into single policy
  - Merge check_ins UPDATE policies into single policy
  - Merge inventory_items SELECT policies into single policy
  - Merge profiles UPDATE policies into single policy

  ### 5. Fix Overly Permissive RLS Policies
  - Remove "Authenticated users can insert check-ins" (allows unrestricted access)
  - Remove "Authenticated users can update check-ins" (allows unrestricted access)
  - Keep only restrictive policies that enforce proper ownership/admin checks

  ### 6. Fix Function Search Path
  - Set search_path for `update_inventory_availability` function

  ## Security Notes
  - All policies now properly enforce ownership or admin privileges
  - Performance optimized by preventing auth function re-evaluation
  - Foreign key indexes added for better query performance
*/

-- Step 1: Add missing indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_check_ins_user_id ON check_ins(user_id);
CREATE INDEX IF NOT EXISTS idx_inventory_checkouts_checked_out_by ON inventory_checkouts(checked_out_by_admin);
CREATE INDEX IF NOT EXISTS idx_inventory_checkouts_returned_by ON inventory_checkouts(returned_by_admin);
CREATE INDEX IF NOT EXISTS idx_scheduled_visits_layout_id ON scheduled_visits(layout_id);

-- Step 2: Remove unused index
DROP INDEX IF EXISTS idx_scheduled_visits_user_id;

-- Step 3: Drop and recreate inventory_items policies with optimized auth checks
DROP POLICY IF EXISTS "Admins can view all inventory items" ON inventory_items;
DROP POLICY IF EXISTS "Members can view all inventory items" ON inventory_items;
DROP POLICY IF EXISTS "Admins can insert inventory items" ON inventory_items;
DROP POLICY IF EXISTS "Admins can update inventory items" ON inventory_items;
DROP POLICY IF EXISTS "Admins can delete inventory items" ON inventory_items;

CREATE POLICY "Users can view all inventory items"
  ON inventory_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert inventory items"
  ON inventory_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update inventory items"
  ON inventory_items FOR UPDATE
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

CREATE POLICY "Admins can delete inventory items"
  ON inventory_items FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

-- Step 4: Drop and recreate inventory_checkouts policies with optimized auth checks
DROP POLICY IF EXISTS "Admins can view all checkouts" ON inventory_checkouts;
DROP POLICY IF EXISTS "Members can view their own checkouts" ON inventory_checkouts;
DROP POLICY IF EXISTS "Admins can insert checkouts" ON inventory_checkouts;
DROP POLICY IF EXISTS "Admins can update checkouts" ON inventory_checkouts;

CREATE POLICY "Users can view checkouts"
  ON inventory_checkouts FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid()) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can insert checkouts"
  ON inventory_checkouts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update checkouts"
  ON inventory_checkouts FOR UPDATE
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

-- Step 5: Drop and recreate profiles policies with optimized auth checks
DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

CREATE POLICY "Users can update profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    id = (select auth.uid()) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = (select auth.uid())
      AND p.is_admin = true
    )
  )
  WITH CHECK (
    id = (select auth.uid()) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = (select auth.uid())
      AND p.is_admin = true
    )
  );

-- Step 6: Drop and recreate check_ins policies - remove overly permissive ones
DROP POLICY IF EXISTS "Authenticated users can insert check-ins" ON check_ins;
DROP POLICY IF EXISTS "Users can create their own check-ins" ON check_ins;
DROP POLICY IF EXISTS "Authenticated users can update check-ins" ON check_ins;
DROP POLICY IF EXISTS "Users can update their own check-ins" ON check_ins;

CREATE POLICY "Users can create check-ins"
  ON check_ins FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid()) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Users can update check-ins"
  ON check_ins FOR UPDATE
  TO authenticated
  USING (
    user_id = (select auth.uid()) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    user_id = (select auth.uid()) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

-- Step 7: Fix function search path - drop trigger first, then recreate function and trigger
DROP TRIGGER IF EXISTS trigger_update_inventory_availability ON inventory_checkouts;

CREATE OR REPLACE FUNCTION update_inventory_availability()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.returned_at IS NULL AND OLD.returned_at IS NOT NULL) THEN
    UPDATE inventory_items
    SET checked_out_count = checked_out_count + 1
    WHERE id = NEW.item_id;
  ELSIF TG_OP = 'UPDATE' AND NEW.returned_at IS NOT NULL AND OLD.returned_at IS NULL THEN
    UPDATE inventory_items
    SET checked_out_count = GREATEST(0, checked_out_count - 1)
    WHERE id = NEW.item_id;
  ELSIF TG_OP = 'DELETE' AND OLD.returned_at IS NULL THEN
    UPDATE inventory_items
    SET checked_out_count = GREATEST(0, checked_out_count - 1)
    WHERE id = OLD.item_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Recreate the trigger
CREATE TRIGGER trigger_update_inventory_availability
  AFTER INSERT OR UPDATE OR DELETE ON inventory_checkouts
  FOR EACH ROW
  EXECUTE FUNCTION update_inventory_availability();
