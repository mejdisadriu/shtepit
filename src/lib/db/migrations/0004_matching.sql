-- Phase 4: hybrid property–client matching (deterministic scoring + semantic hooks).

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS desired_transaction_type text;

ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_desired_tx_valid;
ALTER TABLE clients
  ADD CONSTRAINT clients_desired_tx_valid CHECK (
    desired_transaction_type IS NULL OR desired_transaction_type IN ('sale', 'rent')
  );

COMMENT ON COLUMN clients.desired_transaction_type IS
  'When set, matching treats sale vs rent as a hard constraint. NULL means unknown, not a failure.';

-- Future semantic layer: store a normalized text blob for embedding pipelines.
ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS match_search_text text;

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS match_search_text text;

CREATE TABLE IF NOT EXISTS property_client_matches (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  property_id         uuid        NOT NULL,
  client_id           uuid        NOT NULL,

  score               numeric(5, 2) NOT NULL,
  hard_pass           boolean     NOT NULL,
  algorithm_version   text        NOT NULL,
  explanation         jsonb       NOT NULL,

  semantic_score      numeric(5, 2),
  semantic_status     text        NOT NULL DEFAULT 'not_configured',

  computed_at         timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT property_client_matches_score_range CHECK (score >= 0 AND score <= 100),
  CONSTRAINT property_client_matches_semantic_status_valid CHECK (
    semantic_status IN ('not_configured', 'pending', 'ready', 'skipped')
  ),
  CONSTRAINT property_client_matches_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT property_client_matches_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT property_client_matches_unique UNIQUE (organization_id, property_id, client_id)
);

CREATE INDEX IF NOT EXISTS property_client_matches_org_score_idx
  ON property_client_matches (organization_id, score DESC, computed_at DESC);
CREATE INDEX IF NOT EXISTS property_client_matches_property_idx
  ON property_client_matches (organization_id, property_id, score DESC);
CREATE INDEX IF NOT EXISTS property_client_matches_client_idx
  ON property_client_matches (organization_id, client_id, score DESC);

ALTER TABLE property_client_matches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS property_client_matches_tenant_isolation ON property_client_matches;
CREATE POLICY property_client_matches_tenant_isolation ON property_client_matches
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON property_client_matches TO nexa_app;
