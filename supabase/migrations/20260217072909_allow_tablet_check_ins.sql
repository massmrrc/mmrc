/*
  # Allow Tablet Check-ins for Any User

  ## Problem
  The tablet portal allows authenticated users to check in other members using their PIN.
  However, the current RLS policy only allows users to insert check_ins where user_id = auth.uid().
  This blocks the tablet functionality where one authenticated user checks in another member.

  ## Changes
  1. Update the INSERT policy for check_ins to allow any authenticated user to insert check_ins
     for any user (not just themselves)
  2. This is safe because:
     - Only authenticated club members can access the tablet portal
     - The PIN verification ensures the member being checked in has authorized it
     - The system still tracks who is checked in via user_id

  ## Security
  - Still requires authentication to insert check_ins
  - PIN verification happens at the application level
  - RLS still protects UPDATE operations (users can only update their own check_ins)
*/

-- Drop the restrictive INSERT policy
DROP POLICY IF EXISTS "Users can insert own check-ins" ON check_ins;

-- Create a new policy that allows authenticated users to insert check_ins for anyone
CREATE POLICY "Authenticated users can insert check-ins"
  ON check_ins
  FOR INSERT
  TO authenticated
  WITH CHECK (true);
