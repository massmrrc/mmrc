/*
  # Add Member Access to Inventory

  This migration extends the inventory system to allow members to:
  - View all inventory items
  - See their own checkout history
  - View photos and descriptions of items

  ## Changes

  1. New Columns on inventory_items
    - `description` (text) - Detailed description of the item
    - `photo_url` (text) - URL to the item's photo

  2. New Policies
    - Members can view all inventory items
    - Members can view their own checkout history

  ## Security
  - Members cannot modify inventory items (admin-only)
  - Members can only see their own checkout records
  - All data remains protected by RLS
*/

-- Add description and photo_url to inventory_items
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'inventory_items' AND column_name = 'description'
  ) THEN
    ALTER TABLE inventory_items ADD COLUMN description text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'inventory_items' AND column_name = 'photo_url'
  ) THEN
    ALTER TABLE inventory_items ADD COLUMN photo_url text DEFAULT '';
  END IF;
END $$;

-- Policy for members to view all inventory items
CREATE POLICY "Members can view all inventory items"
  ON inventory_items
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy for members to view their own checkout history
CREATE POLICY "Members can view their own checkouts"
  ON inventory_checkouts
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());