CREATE TABLE IF NOT EXISTS jojo_ai_mobile_codes (
 code_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES dev_portal_users(id) ON DELETE CASCADE,
 challenge TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS jojo_ai_mobile_codes_expiry ON jojo_ai_mobile_codes(expires_at);
