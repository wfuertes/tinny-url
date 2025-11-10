-- Create keyspace with simple replication strategy for single-node setup
-- In production, use NetworkTopologyStrategy with multiple datacenters
CREATE KEYSPACE IF NOT EXISTS tinny
WITH replication = {
  'class': 'SimpleStrategy',
  'replication_factor': 1
};

-- Create the urls table
CREATE TABLE IF NOT EXISTS tinny.urls (
  short_code text PRIMARY KEY,
  original_url text,
  created_at timestamp
);

-- Create index on created_at for potential analytics (optional)
CREATE INDEX IF NOT EXISTS idx_created_at ON tinny.urls (created_at);
