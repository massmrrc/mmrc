/*
  # Fix Inventory Checkout Count Column
  
  ## Problem
  The `update_inventory_availability()` function references a non-existent column 
  `checked_out_count` on the `inventory_items` table, causing checkout/return operations to fail.
  
  ## Solution
  Replace the problematic function with the original implementation that uses the 
  `is_available` boolean column instead of a count column.
  
  ## Changes
  1. Drop existing trigger
  2. Recreate function to use `is_available` column (which exists)
  3. Recreate trigger
  
  ## Security
  - Function maintains SECURITY DEFINER for proper privilege execution
  - Uses correct search_path for security
*/

-- Drop the trigger first
DROP TRIGGER IF EXISTS trigger_update_inventory_availability ON inventory_checkouts;

-- Recreate the function with correct logic using is_available
CREATE OR REPLACE FUNCTION update_inventory_availability()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.returned_at IS NULL THEN
    -- Item was checked out, mark as unavailable
    UPDATE inventory_items
    SET is_available = false, updated_at = now()
    WHERE id = NEW.item_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.returned_at IS NULL AND NEW.returned_at IS NOT NULL THEN
    -- Item was returned, mark as available
    UPDATE inventory_items
    SET is_available = true, updated_at = now()
    WHERE id = NEW.item_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER trigger_update_inventory_availability
  AFTER INSERT OR UPDATE ON inventory_checkouts
  FOR EACH ROW
  EXECUTE FUNCTION update_inventory_availability();
