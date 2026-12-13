/*
# Create BriefReady analysis tables (single-tenant, no auth)

1. New Tables
- `projects`
  - `id` (uuid, primary key) — unique project analysis
  - `original_request` (text) — the exact user-pasted request, never modified
  - `project_title` (text) — editable title derived from the request
  - `created_at` (timestamp) — when the analysis was created
  - `updated_at` (timestamp) — last edit time
- `requirements`
  - `id` (uuid, primary key)
  - `project_id` (uuid, FK -> projects, ON DELETE CASCADE)
  - `description` (text) — what is required
  - `category` (text) — objective | deliverable | feature | pages | design | technical | deadline | content | client_responsibility | developer_responsibility | acceptance_criteria | other
  - `status` (text) — confirmed | unclear | missing
  - `evidence` (text, nullable) — exact supporting phrase from the original request
  - `position` (integer) — display order
- `deliverables`
  - `id` (uuid, primary key)
  - `project_id` (uuid, FK -> projects, ON DELETE CASCADE)
  - `description` (text) — the deliverable or task
  - `completed` (boolean) — checkbox state
  - `needs_confirmation` (boolean) — true when the item still needs client confirmation
  - `position` (integer) — display order
- `questions`
  - `id` (uuid, primary key)
  - `project_id` (uuid, FK -> projects, ON DELETE CASCADE)
  - `text` (text) — the question to send the client
  - `priority` (text) — high | medium | low
  - `position` (integer) — display order
- `project_briefs`
  - `id` (uuid, primary key)
  - `project_id` (uuid, FK -> projects, ON DELETE CASCADE, unique)
  - `sections` (jsonb) — editable brief content: array of { heading, body } plus "To be confirmed" markers

2. Security
- Enable RLS on all five tables.
- BriefReady has no sign-in: it is a single-tenant tool, so all policies target
  `anon, authenticated` and allow the operations the app performs. This is the
  documented exception where `USING (true)` is acceptable — the data is the
  user's own working analysis, and there is no auth model.
- Grant SELECT/INSERT/UPDATE/DELETE to `anon, authenticated` on all tables.

3. Notes
- Child tables cascade on project delete so "start a new analysis / delete
  project" cleans up all related rows.
- `position` columns preserve deterministic ordering of extracted items.
*/

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_request text NOT NULL,
  project_title text NOT NULL DEFAULT 'Untitled Project',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  description text NOT NULL,
  category text NOT NULL,
  status text NOT NULL,
  evidence text,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  description text NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  needs_confirmation boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  text text NOT NULL,
  priority text NOT NULL,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS project_briefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  sections jsonb NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS requirements_project_idx ON requirements(project_id);
CREATE INDEX IF NOT EXISTS deliverables_project_idx ON deliverables(project_id);
CREATE INDEX IF NOT EXISTS questions_project_idx ON questions(project_id);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_briefs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON projects TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON requirements TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON deliverables TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON questions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON project_briefs TO anon, authenticated;

DROP POLICY IF EXISTS "projects_public_select" ON projects;
CREATE POLICY "projects_public_select" ON projects FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "projects_public_insert" ON projects;
CREATE POLICY "projects_public_insert" ON projects FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "projects_public_update" ON projects;
CREATE POLICY "projects_public_update" ON projects FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "projects_public_delete" ON projects;
CREATE POLICY "projects_public_delete" ON projects FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "requirements_public_select" ON requirements;
CREATE POLICY "requirements_public_select" ON requirements FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "requirements_public_insert" ON requirements;
CREATE POLICY "requirements_public_insert" ON requirements FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "requirements_public_update" ON requirements;
CREATE POLICY "requirements_public_update" ON requirements FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "requirements_public_delete" ON requirements;
CREATE POLICY "requirements_public_delete" ON requirements FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "deliverables_public_select" ON deliverables;
CREATE POLICY "deliverables_public_select" ON deliverables FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "deliverables_public_insert" ON deliverables;
CREATE POLICY "deliverables_public_insert" ON deliverables FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "deliverables_public_update" ON deliverables;
CREATE POLICY "deliverables_public_update" ON deliverables FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "deliverables_public_delete" ON deliverables;
CREATE POLICY "deliverables_public_delete" ON deliverables FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "questions_public_select" ON questions;
CREATE POLICY "questions_public_select" ON questions FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "questions_public_insert" ON questions;
CREATE POLICY "questions_public_insert" ON questions FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "questions_public_update" ON questions;
CREATE POLICY "questions_public_update" ON questions FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "questions_public_delete" ON questions;
CREATE POLICY "questions_public_delete" ON questions FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "project_briefs_public_select" ON project_briefs;
CREATE POLICY "project_briefs_public_select" ON project_briefs FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "project_briefs_public_insert" ON project_briefs;
CREATE POLICY "project_briefs_public_insert" ON project_briefs FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "project_briefs_public_update" ON project_briefs;
CREATE POLICY "project_briefs_public_update" ON project_briefs FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "project_briefs_public_delete" ON project_briefs;
CREATE POLICY "project_briefs_public_delete" ON project_briefs FOR DELETE
TO anon, authenticated USING (true);