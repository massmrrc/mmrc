/*
  # Fix Cross-Device Check-In INSERT Policy

  ## Overview
  This migration fixes the INSERT policy for check_ins to allow cross-device check-ins.
  The previous migration only fixed the UPDATE policy but missed the INSERT policy.

  ## Changes

  ### 1. Update check_ins INSERT policy
     - Remove the restriction that only allows users to insert their own check-ins
     - Allow any authenticated user to insert check-ins (security is handled by PIN verification at the application layer)
     - This enables scenarios where:
       - A user can check in on a tablet using their PIN
       - The tablet creates a check-in record for that user
       - Previously this failed because the tablet's auth context is different from the user's

  ## Security Considerations
  - The application layer enforces PIN verification before any check-in operation
  - Users must verify their PIN on the tablet before checking in
  - The RLS policy still requires authentication, preventing anonymous access
  - Club check-in is required before track check-in, adding an additional security layer
*/

-- Drop existing insert policy for check_ins
DROP POLICY IF EXISTS "Users can insert own check-ins" ON check_ins;

-- Create new insert policy that allows any authenticated user to insert check-ins
-- Security is enforced at the application layer through PIN verification
CREATE POLICY "Authenticated users can insert check-ins"
  ON check_ins FOR INSERT
  TO authenticated
  WITH CHECK (true);
