-- Dijital Seyyah Community Contributions & Admin Applications Schema (v82)
-- Managed automatically by Netlify Database (@netlify/database)

CREATE TABLE IF NOT EXISTS contribution_requests (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_email TEXT NOT NULL,
  user_name TEXT NOT NULL,
  request_type TEXT NOT NULL,
  province_key TEXT NOT NULL,
  province_name TEXT NOT NULL,
  title TEXT NOT NULL,
  details TEXT NOT NULL,
  source_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT DEFAULT '',
  reviewed_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_contrib_status_created
  ON contribution_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contrib_user_id
  ON contribution_requests (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_applications (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_email TEXT NOT NULL,
  user_name TEXT NOT NULL,
  favorite_region TEXT DEFAULT '',
  experience TEXT NOT NULL,
  motivation TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT DEFAULT '',
  reviewed_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_admin_app_status_created
  ON admin_applications (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_app_user_id
  ON admin_applications (user_id, created_at DESC);
