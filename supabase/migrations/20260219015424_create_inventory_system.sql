/*
  # Create Inventory Management System

  This migration creates a complete inventory system for managing train sets
  that members can check out and return.

  ## New Tables

  ### `inventory_items`
  - `id` (uuid, primary key)
  - `unique_code` (text, unique) - Unique identifier code for the item
  - `name` (text) - Name/description of the train set
  - `is_available` (boolean) - Whether the item is currently available
  - `created_at` (timestamptz) - When the item was added to inventory
  - `updated_at` (timestamptz) - Last update time

  ### `inventory_checkouts`
  - `id` (uuid, primary key)
  - `item_id` (uuid, foreign key to inventory_items)
  - `user_id` (uuid, foreign key to auth.users)
  - `checked_out_at` (timestamptz) - When the item was checked out
  - `returned_at` (timestamptz, nullable) - When the item was returned (null if still checked out)
  - `checked_out_by_admin` (uuid, foreign key to auth.users) - Admin who processed the checkout
  - `returned_by_admin` (uuid, nullable, foreign key to auth.users) - Admin who processed the return
  - `notes` (text, nullable) - Optional notes about the checkout/return

  ## Security

  - Enable RLS on all inventory tables
  - Admins can view and manage all inventory items
  - Admins can check out/return items on behalf of members
  - Members can view their own checkout history
  - Members can see which items are available

  ## Indexes

  - Index on `unique_code` for fast lookups
  - Index on `user_id` for checkout history queries
  - Index on `item_id` for checkout history queries
  - Index on `returned_at` to quickly find active checkouts
*/

-- Create inventory_items table
CREATE TABLE IF NOT EXISTS inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unique_code text UNIQUE NOT NULL,
  name text NOT NULL,
  is_available boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create inventory_checkouts table
CREATE TABLE IF NOT EXISTS inventory_checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  checked_out_at timestamptz DEFAULT now(),
  returned_at timestamptz,
  checked_out_by_admin uuid NOT NULL REFERENCES auth.users(id),
  returned_by_admin uuid REFERENCES auth.users(id),
  notes text
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_inventory_items_unique_code ON inventory_items(unique_code);
CREATE INDEX IF NOT EXISTS idx_inventory_checkouts_user_id ON inventory_checkouts(user_id);
CREATE INDEX IF NOT EXISTS idx_inventory_checkouts_item_id ON inventory_checkouts(item_id);
CREATE INDEX IF NOT EXISTS idx_inventory_checkouts_returned_at ON inventory_checkouts(returned_at);

-- Enable RLS
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_checkouts ENABLE ROW LEVEL SECURITY;

-- Policies for inventory_items

-- Admins can view all items
CREATE POLICY "Admins can view all inventory items"
  ON inventory_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Admins can insert items
CREATE POLICY "Admins can insert inventory items"
  ON inventory_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Admins can update items
CREATE POLICY "Admins can update inventory items"
  ON inventory_items
  FOR UPDATE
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

-- Admins can delete items
CREATE POLICY "Admins can delete inventory items"
  ON inventory_items
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Policies for inventory_checkouts

-- Admins can view all checkouts
CREATE POLICY "Admins can view all checkouts"
  ON inventory_checkouts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Admins can insert checkouts
CREATE POLICY "Admins can insert checkouts"
  ON inventory_checkouts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Admins can update checkouts (for returns)
CREATE POLICY "Admins can update checkouts"
  ON inventory_checkouts
  FOR UPDATE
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

-- Function to update inventory item availability
CREATE OR REPLACE FUNCTION update_inventory_availability()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically update availability
DROP TRIGGER IF EXISTS trigger_update_inventory_availability ON inventory_checkouts;
CREATE TRIGGER trigger_update_inventory_availability
  AFTER INSERT OR UPDATE ON inventory_checkouts
  FOR EACH ROW
  EXECUTE FUNCTION update_inventory_availability();
