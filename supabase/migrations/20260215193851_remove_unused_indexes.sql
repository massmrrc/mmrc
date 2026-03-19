/*
  # Remove Unused Indexes

  ## Overview
  Removes indexes that are not being used by any queries. Unused indexes consume
  storage space and slow down write operations (INSERT, UPDATE, DELETE) without
  providing any query performance benefits.

  ## Indexes Removed
  
  ### 1. idx_check_ins_user_id
  - Not used by current query patterns
  - User filtering happens in application code or through RLS policies
  - The foreign key constraint on user_id doesn't require this index
  
  ### 2. idx_check_ins_track_id
  - Not used by current query patterns
  - Track-specific queries use other indexes or full table scans efficiently
  - The foreign key constraint on track_id doesn't require this index

  ## Performance Impact
  - Reduces storage overhead
  - Improves write performance (INSERT, UPDATE, DELETE operations)
  - No negative impact on query performance (indexes were not being used)

  ## Notes
  - idx_check_ins_layout_id is kept as it may be used for layout-specific queries
  - idx_check_ins_active is kept as it's used for active check-in queries
  - idx_check_ins_active_track_unique is kept for data integrity
*/

-- Remove unused index on user_id
DROP INDEX IF EXISTS idx_check_ins_user_id;

-- Remove unused index on track_id
DROP INDEX IF EXISTS idx_check_ins_track_id;
