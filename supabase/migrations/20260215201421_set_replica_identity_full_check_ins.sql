/*
  # Set Replica Identity to FULL for check_ins

  ## Changes
  - Set REPLICA IDENTITY FULL for check_ins table
  
  ## Why This is Needed
  - By default, tables use REPLICA IDENTITY DEFAULT which only sends primary key values
  - For realtime to properly broadcast INSERT events with all column data, we need FULL
  - This ensures subscribed clients receive complete row data for all changes
  
  ## Impact
  - Enables realtime clients to receive full row data on INSERT/UPDATE/DELETE
  - Slightly increases replication overhead but necessary for proper realtime functionality
*/

-- Set replica identity to FULL for check_ins to ensure realtime broadcasts complete data
ALTER TABLE check_ins REPLICA IDENTITY FULL;

-- Also set for club_check_ins to ensure consistency
ALTER TABLE club_check_ins REPLICA IDENTITY FULL;
