/*
  # Fix Remaining Security Issues

  This migration addresses additional security and performance issues:

  ## 1. Add Missing Index
     - Add index on `scheduled_visits.user_id` (foreign key to profiles)
     - Improves query performance for user-based lookups

  ## 2. Remove Unused Indexes
     - Drop `idx_check_ins_user_id` (created in previous migration but not being used)
     - Drop `idx_scheduled_visits_layout_id` (created in previous migration but not being used)
     - These indexes are not providing value and consume unnecessary storage

  Note: The following issues must be addressed through the Supabase Dashboard:
  - Auth DB Connection Strategy: Navigate to Settings > Database > Connection pooling
    and switch from fixed connection count to percentage-based allocation
  - Leaked Password Protection: Navigate to Authentication > Settings > Security
    and enable "Hook up to HaveIBeenPwned" to prevent compromised passwords
*/

-- 1. Add missing index for scheduled_visits.user_id foreign key
CREATE INDEX IF NOT EXISTS idx_scheduled_visits_user_id ON scheduled_visits(user_id);

-- 2. Drop unused indexes that aren't providing query performance benefits
DROP INDEX IF EXISTS idx_check_ins_user_id;
DROP INDEX IF EXISTS idx_scheduled_visits_layout_id;