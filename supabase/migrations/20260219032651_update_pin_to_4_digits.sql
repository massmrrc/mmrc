/*
  # Update PIN constraint to 4 digits

  1. Changes
    - Clear existing 6-digit PINs (users will need to reset them)
    - Drop existing 6-digit PIN constraint
    - Add new 4-digit PIN constraint
    - Update column comment

  2. Notes
    - All existing PINs are cleared for safety
    - Users will need to set new 4-digit PINs
*/

-- Clear all existing PINs since we're changing from 6 to 4 digits
UPDATE profiles SET pin = NULL WHERE pin IS NOT NULL;

-- Drop the old constraint
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_pin_check;

-- Add new constraint for 4-digit PINs
ALTER TABLE profiles ADD CONSTRAINT profiles_pin_check CHECK (pin ~ '^\d{4}$');

-- Update the comment
COMMENT ON COLUMN profiles.pin IS 'Four-digit PIN for tablet check-in authentication';
