/*
  # Enable full realtime support for inventory tables

  1. Changes
    - Set replica identity to FULL for inventory_items table
    - Set replica identity to FULL for inventory_checkouts table
    - This ensures realtime subscriptions receive complete row data on all changes

  2. Security
    - No security changes
    - Only affects realtime event payload contents
*/

-- Set replica identity to FULL for complete realtime updates
ALTER TABLE inventory_items REPLICA IDENTITY FULL;
ALTER TABLE inventory_checkouts REPLICA IDENTITY FULL;
