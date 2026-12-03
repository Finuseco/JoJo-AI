-- Additive: web sessions and existing project data are unchanged.
CREATE TABLE IF NOT EXISTS jojo_ai_mobile_sessions (
 token_hash TEXT PRIMARY KEY,
 user_id INTEGER NOT NULL REFERENCES dev_portal_users(id) ON DELETE CASCADE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS jojo_ai_mobile_sessions_user ON jojo_ai_mobile_sessions(user_id);
