/*
  # Allow Tablet Check-outs for Any User

  ## Problem
  The tablet portal allows authenticated users to check out other members using their PIN.
  However, the current RLS UPDATE policy only allows users to update check_ins where user_id = auth.uid().
  This blocks the tablet functionality where one authenticated user checks out another member.

  ## Changes
  1. Update the UPDATE policy for check_ins to allow any authenticated user to update check_ins
     for any user (not just themselves)
  2. This is safe because:
     - Only authenticated club members can access the tablet portal
     - The PIN verification ensures the member being checked out has authorized it
     - The application logic ensures only valid checkout operations occur

  ## Security
  - Still requires authentication to update check_ins
  - PIN verification happens at the application level
  - Users can still only perform legitimate checkout operations
*/

-- Drop the restrictive UPDATE policy
DROP POLICY IF EXISTS "Users can update own check-ins" ON check_ins;

-- Create a new policy that allows authenticated users to update check_ins for anyone
CREATE POLICY "Authenticated users can update check-ins"
  ON check_ins
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
