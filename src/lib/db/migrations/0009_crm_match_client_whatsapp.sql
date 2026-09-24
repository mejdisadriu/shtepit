-- Phase 9 follow-up: client WhatsApp for CRM match alerts + dedupe log.

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS whatsapp_phone text,
  ADD COLUMN IF NOT EXISTS whatsapp_consent_at timestamptz;

CREATE TABLE IF NOT EXISTS crm_client_match_alerts (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id       uuid        NOT NULL,
  property_id     uuid        NOT NULL,
  score           numeric(5, 2) NOT NULL,
  client_notified boolean     NOT NULL DEFAULT false,
  agent_notified  boolean     NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT crm_client_match_alerts_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT crm_client_match_alerts_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT crm_client_match_alerts_unique UNIQUE (organization_id, client_id, property_id),
  CONSTRAINT crm_client_match_alerts_score_range CHECK (score >= 0 AND score <= 100)
);

CREATE INDEX IF NOT EXISTS crm_client_match_alerts_property_idx
  ON crm_client_match_alerts (organization_id, property_id);

ALTER TABLE crm_client_match_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS crm_client_match_alerts_tenant_isolation ON crm_client_match_alerts;
CREATE POLICY crm_client_match_alerts_tenant_isolation ON crm_client_match_alerts
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON crm_client_match_alerts TO nexa_app;
