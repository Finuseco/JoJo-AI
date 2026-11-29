CREATE TABLE IF NOT EXISTS jojo_ai_provider_accounts (
 user_id INTEGER NOT NULL REFERENCES dev_portal_users(id) ON DELETE CASCADE,
 provider TEXT NOT NULL CHECK (provider IN ('gemini','claude')),
 key_ciphertext TEXT NOT NULL,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,provider)
);
