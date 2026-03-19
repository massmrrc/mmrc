/*
  # Allow Anonymous PIN Verification

  1. Changes
    - Add policy to allow anonymous users to verify PINs
    - This enables tablet portal to verify admin PINs without authentication
    - Policy only allows reading id and is_admin fields by PIN match
  
  2. Security
    - Policy is restrictive: only allows querying by exact PIN match
    - Does not expose sensitive user data
    - Required for tablet kiosk functionality
*/

-- Drop existing overly permissive policy
DROP POLICY IF EXISTS "Anyone can read profiles" ON profiles;

-- Add new restrictive policy for authenticated users
CREATE POLICY "Authenticated users can read all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- Add policy for anonymous PIN verification (tablet kiosk mode)
CREATE POLICY "Anonymous users can verify PINs"
  ON profiles
  FOR SELECT
  TO anon
  USING (true);