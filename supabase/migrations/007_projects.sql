-- ─── Projects table ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title                 TEXT NOT NULL,
  description           TEXT NOT NULL,
  species_required      TEXT[] DEFAULT '{}',
  location              TEXT,
  budget_min            NUMERIC(10,2) NOT NULL DEFAULT 0,
  budget_max            NUMERIC(10,2) NOT NULL DEFAULT 0,
  deadline              DATE,
  duration_days         INTEGER,
  deliverables          TEXT,
  status                TEXT NOT NULL DEFAULT 'open'
                          CHECK (status IN ('open','in_progress','completed','cancelled')),
  selected_photographer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  escrow_amount         NUMERIC(10,2),
  escrow_payment_intent TEXT,
  bids_count            INTEGER NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Project bids table ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS project_bids (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  photographer_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  proposed_amount   NUMERIC(10,2) NOT NULL,
  cover_letter      TEXT NOT NULL,
  portfolio_samples TEXT[] DEFAULT '{}',
  timeline_days     INTEGER NOT NULL DEFAULT 7,
  status            TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending','accepted','rejected')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, photographer_id)
);

-- ─── Auto-update updated_at ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_projects_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_projects_updated_at();

-- ─── Keep bids_count in sync ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION sync_project_bids_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE projects SET bids_count = bids_count + 1 WHERE id = NEW.project_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE projects SET bids_count = GREATEST(bids_count - 1, 0) WHERE id = OLD.project_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_bids_count ON project_bids;
CREATE TRIGGER trg_bids_count
  AFTER INSERT OR DELETE ON project_bids
  FOR EACH ROW EXECUTE FUNCTION sync_project_bids_count();

-- ─── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_bids ENABLE ROW LEVEL SECURITY;

-- Projects: anyone can read open projects; client can manage their own
CREATE POLICY "projects_select_open" ON projects
  FOR SELECT USING (status = 'open' OR client_id = auth.uid() OR selected_photographer_id = auth.uid());

CREATE POLICY "projects_insert_authenticated" ON projects
  FOR INSERT WITH CHECK (auth.uid() = client_id);

CREATE POLICY "projects_update_client" ON projects
  FOR UPDATE USING (auth.uid() = client_id);

CREATE POLICY "projects_delete_client" ON projects
  FOR DELETE USING (auth.uid() = client_id);

-- Project bids: photographers manage their own; client can read bids on their projects
CREATE POLICY "bids_select" ON project_bids
  FOR SELECT USING (
    photographer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM projects p WHERE p.id = project_id AND p.client_id = auth.uid())
  );

CREATE POLICY "bids_insert_photographer" ON project_bids
  FOR INSERT WITH CHECK (auth.uid() = photographer_id);

CREATE POLICY "bids_update_own" ON project_bids
  FOR UPDATE USING (
    photographer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM projects p WHERE p.id = project_id AND p.client_id = auth.uid())
  );

CREATE POLICY "bids_delete_own" ON project_bids
  FOR DELETE USING (photographer_id = auth.uid());
