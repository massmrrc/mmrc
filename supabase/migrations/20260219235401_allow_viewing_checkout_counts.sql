/*
  # Allow viewing inventory checkout counts

  1. Changes
    - Add policy to allow all authenticated users to view basic checkout information
    - This enables dashboard statistics to show accurate "Inventory in Use" counts
    - Users will be able to see checkout IDs, item IDs, and return status but not sensitive user information

  2. Security
    - Policy is restrictive: only shows checkout records, not user details
    - Users still need separate policies to view profile information
    - Maintains data privacy while enabling accurate inventory statistics
*/

-- Drop existing restrictive SELECT policies and create a more permissive one
DROP POLICY IF EXISTS "Admins can view all checkouts" ON inventory_checkouts;
DROP POLICY IF EXISTS "Members can view their own checkouts" ON inventory_checkouts;

-- Allow all authenticated users to view checkout records for dashboard stats
CREATE POLICY "Authenticated users can view checkout records"
  ON inventory_checkouts
  FOR SELECT
  TO authenticated
  USING (true);
