-- Phase 20: Property viewings (calendar & appointments).

CREATE TABLE IF NOT EXISTS viewings (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id           uuid        NOT NULL,
  property_id         uuid        NOT NULL,
  assigned_agent_id   text        NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  starts_at           timestamptz NOT NULL,
  duration_minutes    integer     NOT NULL DEFAULT 30,
  status              text        NOT NULL DEFAULT 'scheduled',
  notes               text,
  reminder_sent_at    timestamptz,
  created_by_id       text        REFERENCES users (id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT viewings_status_valid CHECK (
    status IN ('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show')
  ),
  CONSTRAINT viewings_duration_positive CHECK (duration_minutes > 0 AND duration_minutes <= 480),
  CONSTRAINT viewings_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE RESTRICT,
  CONSTRAINT viewings_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS viewings_org_starts_at_idx
  ON viewings (organization_id, starts_at);

CREATE INDEX IF NOT EXISTS viewings_org_agent_starts_idx
  ON viewings (organization_id, assigned_agent_id, starts_at);

CREATE INDEX IF NOT EXISTS viewings_reminder_idx
  ON viewings (organization_id, status, starts_at)
  WHERE reminder_sent_at IS NULL;

ALTER TABLE viewings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS viewings_tenant_isolation ON viewings;
CREATE POLICY viewings_tenant_isolation ON viewings
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON viewings TO nexa_app;
