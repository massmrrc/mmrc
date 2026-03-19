/*
  # Fix profiles replica identity for realtime
  
  1. Changes
    - Set profiles table to REPLICA IDENTITY FULL
    - This ensures realtime receives complete row data for profile changes
*/

ALTER TABLE profiles REPLICA IDENTITY FULL;
