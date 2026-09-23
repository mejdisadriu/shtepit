-- Phase 2 CRM: clients, activities, notes, tasks.
--
-- Leads and clients are one table distinguished by `stage`; see
-- docs/adr/0006-crm-data-model.md for why there is no conversion step.
--
-- Two integrity ideas run through this file:
--
--   * Row-level security scopes every read and write to one organization,
--     exactly as in 0001. The tenant role owns nothing and has no BYPASSRLS.
--
--   * Composite foreign keys make cross-organization references impossible
--     at the storage layer, not merely unlikely. A note referencing a client
--     carries (organization_id, client_id) and the target requires both to
--     match, so a mismatched pair is rejected even with RLS disabled.

-- Fast fuzzy matching for the client search box. Contrib, present on any
-- mainstream PostgreSQL; the search still works without the indexes it
-- enables, just more slowly.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

-- Keeps updated_at truthful even when a write forgets to set it.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;

-- ---------------------------------------------------------------------------
-- Clients
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS clients (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,

  name                text        NOT NULL,
  email               text,
  phone               text,
  preferred_language  text,

  budget_min          numeric(14, 2),
  budget_max          numeric(14, 2),
  budget_currency     text        NOT NULL DEFAULT 'EUR',
  preferred_locations text[]      NOT NULL DEFAULT '{}',
  property_types      text[]      NOT NULL DEFAULT '{}',
  bedrooms_min        integer,
  bedrooms_max        integer,
  requirements        text,
  urgency             text        NOT NULL DEFAULT 'medium',

  stage               text        NOT NULL DEFAULT 'new',
  source              text,
  assigned_agent_id   text,

  stage_changed_at    timestamptz NOT NULL DEFAULT now(),
  last_activity_at    timestamptz NOT NULL DEFAULT now(),
  created_by_id       text        REFERENCES users (id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT clients_org_id_unique UNIQUE (organization_id, id),

  CONSTRAINT clients_stage_valid CHECK (
    stage IN ('new', 'contacted', 'qualified', 'active', 'viewing', 'offer', 'won', 'lost')
  ),
  CONSTRAINT clients_urgency_valid CHECK (urgency IN ('low', 'medium', 'high')),
  CONSTRAINT clients_name_present CHECK (length(btrim(name)) > 0),
  CONSTRAINT clients_budget_order CHECK (
    budget_min IS NULL OR budget_max IS NULL OR budget_max >= budget_min
  ),
  CONSTRAINT clients_budget_non_negative CHECK (
    (budget_min IS NULL OR budget_min >= 0) AND (budget_max IS NULL OR budget_max >= 0)
  ),
  CONSTRAINT clients_bedrooms_order CHECK (
    bedrooms_min IS NULL OR bedrooms_max IS NULL OR bedrooms_max >= bedrooms_min
  ),
  CONSTRAINT clients_bedrooms_non_negative CHECK (
    (bedrooms_min IS NULL OR bedrooms_min >= 0) AND (bedrooms_max IS NULL OR bedrooms_max >= 0)
  ),

  CONSTRAINT clients_agent_is_member FOREIGN KEY (organization_id, assigned_agent_id)
    REFERENCES memberships (organization_id, user_id)
);

COMMENT ON CONSTRAINT clients_agent_is_member ON clients IS
  'A client can only be assigned to a member of the owning organization. NULL assignments skip the check (MATCH SIMPLE), which is what unassigned means. Removing a member requires reassigning their clients first, by design.';

CREATE INDEX IF NOT EXISTS clients_org_stage_idx
  ON clients (organization_id, stage);
CREATE INDEX IF NOT EXISTS clients_org_agent_idx
  ON clients (organization_id, assigned_agent_id);
CREATE INDEX IF NOT EXISTS clients_org_updated_idx
  ON clients (organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS clients_org_created_idx
  ON clients (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS clients_org_last_activity_idx
  ON clients (organization_id, last_activity_at DESC);

-- Array containment, for "any of these locations / property types".
CREATE INDEX IF NOT EXISTS clients_locations_idx
  ON clients USING gin (preferred_locations);
CREATE INDEX IF NOT EXISTS clients_property_types_idx
  ON clients USING gin (property_types);

-- Substring and typo-tolerant matching for the search box.
CREATE INDEX IF NOT EXISTS clients_name_trgm_idx
  ON clients USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS clients_email_trgm_idx
  ON clients USING gin (email gin_trgm_ops);
CREATE INDEX IF NOT EXISTS clients_phone_trgm_idx
  ON clients USING gin (phone gin_trgm_ops);

DROP TRIGGER IF EXISTS clients_set_updated_at ON clients;
CREATE TRIGGER clients_set_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- Activities: the client timeline
-- ---------------------------------------------------------------------------
--
-- Append-only from the application's point of view: the timeline records what
-- happened, so the tenant role is granted INSERT and SELECT but not UPDATE.
-- Deletion cascades with the client it belongs to.

CREATE TABLE IF NOT EXISTS activities (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id       uuid        NOT NULL,
  type            text        NOT NULL,
  summary         text        NOT NULL,
  detail          text,
  metadata        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  actor_user_id   text        REFERENCES users (id) ON DELETE SET NULL,
  occurred_at     timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT activities_type_valid CHECK (
    type IN (
      'client_created', 'stage_changed', 'assigned', 'unassigned',
      'details_updated', 'note_added', 'task_created', 'task_completed',
      'call', 'email', 'meeting', 'viewing'
    )
  ),
  CONSTRAINT activities_summary_present CHECK (length(btrim(summary)) > 0),
  CONSTRAINT activities_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS activities_client_time_idx
  ON activities (organization_id, client_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS activities_org_time_idx
  ON activities (organization_id, occurred_at DESC);

-- ---------------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS notes (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id       uuid        NOT NULL,
  body            text        NOT NULL,
  pinned          boolean     NOT NULL DEFAULT false,
  author_user_id  text        REFERENCES users (id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT notes_body_present CHECK (length(btrim(body)) > 0),
  CONSTRAINT notes_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS notes_client_idx
  ON notes (organization_id, client_id, pinned DESC, created_at DESC);

DROP TRIGGER IF EXISTS notes_set_updated_at ON notes;
CREATE TRIGGER notes_set_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
--
-- client_id is nullable: not every piece of follow-up work belongs to a
-- specific client.

CREATE TABLE IF NOT EXISTS tasks (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id       uuid,
  title           text        NOT NULL,
  description     text,
  status          text        NOT NULL DEFAULT 'open',
  priority        text        NOT NULL DEFAULT 'normal',
  due_at          timestamptz,
  assigned_to_id  text,
  completed_at    timestamptz,
  completed_by_id text        REFERENCES users (id) ON DELETE SET NULL,
  created_by_id   text        REFERENCES users (id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT tasks_title_present CHECK (length(btrim(title)) > 0),
  CONSTRAINT tasks_status_valid CHECK (status IN ('open', 'done', 'cancelled')),
  CONSTRAINT tasks_priority_valid CHECK (priority IN ('low', 'normal', 'high')),
  CONSTRAINT tasks_completion_consistent CHECK (
    (status = 'done') = (completed_at IS NOT NULL)
  ),
  CONSTRAINT tasks_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT tasks_assignee_is_member FOREIGN KEY (organization_id, assigned_to_id)
    REFERENCES memberships (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS tasks_org_status_due_idx
  ON tasks (organization_id, status, due_at);
CREATE INDEX IF NOT EXISTS tasks_org_assignee_idx
  ON tasks (organization_id, assigned_to_id, status);
CREATE INDEX IF NOT EXISTS tasks_client_idx
  ON tasks (organization_id, client_id, status);

DROP TRIGGER IF EXISTS tasks_set_updated_at ON tasks;
CREATE TRIGGER tasks_set_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

ALTER TABLE clients    ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks      ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS clients_tenant_isolation ON clients;
CREATE POLICY clients_tenant_isolation ON clients
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS activities_tenant_isolation ON activities;
CREATE POLICY activities_tenant_isolation ON activities
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS notes_tenant_isolation ON notes;
CREATE POLICY notes_tenant_isolation ON notes
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS tasks_tenant_isolation ON tasks;
CREATE POLICY tasks_tenant_isolation ON tasks
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

GRANT SELECT, INSERT, UPDATE, DELETE ON clients TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON notes   TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks   TO nexa_app;

-- The timeline records what happened. No UPDATE, and no DELETE except the
-- cascade from removing the client itself.
GRANT SELECT, INSERT ON activities TO nexa_app;
