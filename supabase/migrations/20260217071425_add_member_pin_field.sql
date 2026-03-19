/*
  # Add PIN field for member authentication

  1. Changes
    - Add `pin` column to `profiles` table
      - 6-digit numeric PIN for tablet check-in authentication
      - Optional field, members must set it to use tablet check-in
    
  2. Security
    - PIN is stored as text to preserve leading zeros
    - No direct RLS changes needed (existing policies cover this)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'pin'
  ) THEN
    ALTER TABLE profiles ADD COLUMN pin text CHECK (pin ~ '^\d{6}$');
    COMMENT ON COLUMN profiles.pin IS 'Six-digit PIN for tablet check-in authentication';
  END IF;
END $$;