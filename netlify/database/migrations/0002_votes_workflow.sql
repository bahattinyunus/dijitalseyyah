-- Dijital Seyyah v83: Fider-inspired Voting & Sveltia Editorial Workflow
-- Adds votes_count + contribution_votes table for authenticated 1-person-1-vote upvoting

ALTER TABLE contribution_requests
  ADD COLUMN IF NOT EXISTS votes_count INT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS contribution_votes (
  contribution_id BIGINT NOT NULL REFERENCES contribution_requests(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (contribution_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_contrib_votes_count
  ON contribution_requests (votes_count DESC, created_at DESC);
