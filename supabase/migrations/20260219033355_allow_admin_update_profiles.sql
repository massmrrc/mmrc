/*
  # Allow Admins to Update Member Profiles

  1. Changes
    - Add policy for admins to update any profile's information
    - This allows admins in the Members section to edit phone numbers, PINs, addresses, etc.

  2. Security
    - Policy checks that the user making the update has `is_admin = true`
    - Regular users can still only update their own profiles via existing policy
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'profiles' 
    AND policyname = 'Admins can update any profile'
  ) THEN
    CREATE POLICY "Admins can update any profile"
      ON profiles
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
  END IF;
END $$;