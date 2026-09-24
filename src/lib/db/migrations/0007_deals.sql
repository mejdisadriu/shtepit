-- Phase 7: Deals — closed transactions linked to clients and properties.

-- ---------------------------------------------------------------------------
-- Deals
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS deals (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id         text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id               uuid        NOT NULL,
  property_id             uuid        NOT NULL,

  status                  text        NOT NULL DEFAULT 'draft',
  transaction_type        text        NOT NULL DEFAULT 'sale',

  agreed_price            numeric(14, 2),
  currency                text        NOT NULL DEFAULT 'EUR',
  commission_type         text        NOT NULL DEFAULT 'percentage',
  commission_value        numeric(14, 4),
  commission_amount       numeric(14, 2),

  expected_close_date     date,
  actual_close_date       date,

  assigned_agent_id       text,
  co_agent_id             text,
  referral_agent_id       text,

  notes                   text,
  cancellation_reason     text,

  created_by_id           text        REFERENCES users (id) ON DELETE SET NULL,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT deals_status_valid CHECK (
    status IN ('draft', 'negotiating', 'under_contract', 'closed', 'cancelled')
  ),
  CONSTRAINT deals_transaction_type_valid CHECK (
    transaction_type IN ('sale', 'rent')
  ),
  CONSTRAINT deals_commission_type_valid CHECK (
    commission_type IN ('percentage', 'fixed')
  ),
  CONSTRAINT deals_agreed_price_non_negative CHECK (
    agreed_price IS NULL OR agreed_price >= 0
  ),
  CONSTRAINT deals_commission_value_non_negative CHECK (
    commission_value IS NULL OR commission_value >= 0
  ),
  CONSTRAINT deals_commission_amount_non_negative CHECK (
    commission_amount IS NULL OR commission_amount >= 0
  ),
  CONSTRAINT deals_cancel_reason_when_cancelled CHECK (
    status <> 'cancelled' OR (cancellation_reason IS NOT NULL AND length(btrim(cancellation_reason)) > 0)
  ),
  CONSTRAINT deals_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE RESTRICT,
  CONSTRAINT deals_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE RESTRICT,
  CONSTRAINT deals_assigned_agent_is_member FOREIGN KEY (organization_id, assigned_agent_id)
    REFERENCES memberships (organization_id, user_id),
  CONSTRAINT deals_co_agent_is_member FOREIGN KEY (organization_id, co_agent_id)
    REFERENCES memberships (organization_id, user_id),
  CONSTRAINT deals_referral_agent_is_member FOREIGN KEY (organization_id, referral_agent_id)
    REFERENCES memberships (organization_id, user_id),

  CONSTRAINT deals_org_id_unique UNIQUE (organization_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS deals_one_closed_per_property_idx
  ON deals (organization_id, property_id)
  WHERE status = 'closed';

CREATE INDEX IF NOT EXISTS deals_org_status_idx
  ON deals (organization_id, status);
CREATE INDEX IF NOT EXISTS deals_org_agent_idx
  ON deals (organization_id, assigned_agent_id);
CREATE INDEX IF NOT EXISTS deals_org_updated_idx
  ON deals (organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS deals_org_expected_close_idx
  ON deals (organization_id, expected_close_date);
CREATE INDEX IF NOT EXISTS deals_org_actual_close_idx
  ON deals (organization_id, actual_close_date);

DROP TRIGGER IF EXISTS deals_set_updated_at ON deals;
CREATE TRIGGER deals_set_updated_at
  BEFORE UPDATE ON deals
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- Deal documents (storage metadata)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS deal_documents (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  deal_id             uuid        NOT NULL,
  storage_object_id   uuid        NOT NULL,
  label               text        NOT NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT deal_documents_label_present CHECK (length(btrim(label)) > 0),
  CONSTRAINT deal_documents_deal_same_org FOREIGN KEY (organization_id, deal_id)
    REFERENCES deals (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT deal_documents_object_same_org FOREIGN KEY (organization_id, storage_object_id)
    REFERENCES storage_objects (organization_id, id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS deal_documents_deal_idx
  ON deal_documents (organization_id, deal_id);

-- ---------------------------------------------------------------------------
-- Deal activity timeline
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS deal_activities (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  deal_id         uuid        NOT NULL,
  type            text        NOT NULL,
  summary         text        NOT NULL,
  detail          text,
  metadata        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  actor_user_id   text        REFERENCES users (id) ON DELETE SET NULL,
  occurred_at     timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT deal_activities_type_valid CHECK (
    type IN ('deal_created', 'status_changed', 'details_updated', 'document_added', 'document_removed')
  ),
  CONSTRAINT deal_activities_summary_present CHECK (length(btrim(summary)) > 0),
  CONSTRAINT deal_activities_deal_same_org FOREIGN KEY (organization_id, deal_id)
    REFERENCES deals (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS deal_activities_deal_time_idx
  ON deal_activities (organization_id, deal_id, occurred_at DESC);

-- ---------------------------------------------------------------------------
-- Extend client & property activity types for deal events
-- ---------------------------------------------------------------------------

ALTER TABLE activities DROP CONSTRAINT IF EXISTS activities_type_valid;
ALTER TABLE activities
  ADD CONSTRAINT activities_type_valid CHECK (
    type IN (
      'client_created', 'stage_changed', 'assigned', 'unassigned',
      'details_updated', 'note_added', 'task_created', 'task_completed',
      'call', 'email', 'meeting', 'viewing', 'marketplace_inquiry',
      'deal_created', 'deal_status_changed', 'deal_closed', 'deal_cancelled'
    )
  );

ALTER TABLE property_activities DROP CONSTRAINT IF EXISTS property_activities_type_valid;
ALTER TABLE property_activities
  ADD CONSTRAINT property_activities_type_valid CHECK (
    type IN (
      'property_created', 'details_updated', 'status_changed', 'archived',
      'restored', 'media_added', 'media_removed', 'document_added',
      'document_removed', 'price_changed',
      'deal_created', 'deal_closed', 'deal_cancelled', 'deal_status_changed'
    )
  );

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

ALTER TABLE deals            ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_documents   ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_activities  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS deals_tenant_isolation ON deals;
CREATE POLICY deals_tenant_isolation ON deals
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS deal_documents_tenant_isolation ON deal_documents;
CREATE POLICY deal_documents_tenant_isolation ON deal_documents
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS deal_activities_tenant_isolation ON deal_activities;
CREATE POLICY deal_activities_tenant_isolation ON deal_activities
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON deals            TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON deal_documents   TO nexa_app;
GRANT SELECT, INSERT ON deal_activities                  TO nexa_app;
