CREATE TABLE IF NOT EXISTS jojo_ai_tool_proposals (
 id UUID PRIMARY KEY,
 project_id INTEGER NOT NULL REFERENCES jojo_ai_projects(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES dev_portal_users(id) ON DELETE CASCADE,
 command TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','prepared','running','complete','failed','rejected')),
 preparation JSONB,
 result JSONB,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS jojo_ai_tool_proposals_project ON jojo_ai_tool_proposals(project_id,created_at DESC);
