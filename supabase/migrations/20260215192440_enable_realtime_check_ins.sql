/*
  # Enable Realtime for Check-ins Table

  ## Changes
  - Enable realtime replication for check_ins table to ensure live updates work properly
  - This allows the Dashboard to receive immediate updates when check-ins change

  ## Notes
  - Realtime must be enabled at the table level for postgres_changes subscriptions to work
  - This ensures users see live updates when other members check in/out of tracks
*/

-- Enable realtime for check_ins table
ALTER PUBLICATION supabase_realtime ADD TABLE check_ins;