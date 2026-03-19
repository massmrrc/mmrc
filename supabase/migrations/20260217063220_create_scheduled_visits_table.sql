/*
  # Create Scheduled Visits Table

  1. New Tables
    - `scheduled_visits`
      - `id` (uuid, primary key) - Unique identifier for the scheduled visit
      - `user_id` (uuid, foreign key) - References the member scheduling the visit
      - `layout_id` (uuid, foreign key) - References the layout they plan to use
      - `scheduled_date` (date) - The date of the planned visit
      - `start_time` (time) - When they plan to arrive
      - `end_time` (time) - When they plan to leave
      - `notes` (text, optional) - Any additional notes about the visit
      - `created_at` (timestamptz) - When the schedule was created
      - `updated_at` (timestamptz) - When the schedule was last updated

  2. Security
    - Enable RLS on `scheduled_visits` table
    - Add policy for authenticated users to view all scheduled visits
    - Add policy for users to create their own scheduled visits
    - Add policy for users to update their own scheduled visits
    - Add policy for users to delete their own scheduled visits

  3. Indexes
    - Add index on scheduled_date for efficient date-based queries
    - Add index on user_id for efficient user-based queries
    - Add composite index on (scheduled_date, layout_id) for calendar views
*/

-- Create scheduled_visits table
CREATE TABLE IF NOT EXISTS scheduled_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  layout_id uuid NOT NULL REFERENCES layouts(id) ON DELETE CASCADE,
  scheduled_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_time_range CHECK (end_time > start_time)
);

-- Enable RLS
ALTER TABLE scheduled_visits ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to view all scheduled visits
CREATE POLICY "Authenticated users can view all scheduled visits"
  ON scheduled_visits
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy for users to create their own scheduled visits
CREATE POLICY "Users can create their own scheduled visits"
  ON scheduled_visits
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy for users to update their own scheduled visits
CREATE POLICY "Users can update their own scheduled visits"
  ON scheduled_visits
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy for users to delete their own scheduled visits
CREATE POLICY "Users can delete their own scheduled visits"
  ON scheduled_visits
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_scheduled_visits_date ON scheduled_visits(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_scheduled_visits_user_id ON scheduled_visits(user_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_visits_date_layout ON scheduled_visits(scheduled_date, layout_id);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_scheduled_visits_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_scheduled_visits_updated_at
  BEFORE UPDATE ON scheduled_visits
  FOR EACH ROW
  EXECUTE FUNCTION update_scheduled_visits_updated_at();
