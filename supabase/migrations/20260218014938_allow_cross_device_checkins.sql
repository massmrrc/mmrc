/*
  # Allow Cross-Device Check-Ins and Check-Outs

  ## Overview
  This migration updates the RLS policies to allow users to check out from any device
  (phone or tablet) as long as they provide valid PIN authentication.

  ## Changes

  ### 1. Update check_ins RLS policies
     - Remove the restriction that only allows users to update their own check-ins
     - Allow any authenticated user to update check-ins (security is handled by PIN verification at the application layer)
     - This enables scenarios where:
       - A user checks in on their phone and checks out on a tablet
       - A user checks in on a tablet and checks out on their phone

  ## Security Considerations
  - The application layer enforces PIN verification before any check-in/check-out operation
  - Users must verify their PIN on the tablet before checking in or out
  - Users are authenticated on their phone, so they can only check out their own tracks
  - The RLS policy still requires authentication, preventing anonymous access
*/

-- Drop existing update policy for check_ins
DROP POLICY IF EXISTS "Users can update own check-ins" ON check_ins;

-- Create new update policy that allows any authenticated user to update check-ins
-- Security is enforced at the application layer through PIN verification
CREATE POLICY "Authenticated users can update check-ins"
  ON check_ins FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
