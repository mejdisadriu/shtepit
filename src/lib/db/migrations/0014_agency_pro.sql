-- Agency Pro Suite: inbox, lead routing, portals, documents, commission splits.

-- ---------------------------------------------------------------------------
-- Lead routing (one row per organization)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS lead_routing_rules (
  organization_id       text        PRIMARY KEY REFERENCES organizations (id) ON DELETE CASCADE,
  enabled               boolean     NOT NULL DEFAULT true,
  strategy              text        NOT NULL DEFAULT 'listing_agent',
  fallback_agent_id     text,
  round_robin_cursor    text,
  updated_at            timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT lead_routing_strategy_valid CHECK (
    strategy IN ('listing_agent', 'round_robin', 'fallback_agent')
  ),
  CONSTRAINT lead_routing_fallback_is_member FOREIGN KEY (organization_id, fallback_agent_id)
    REFERENCES memberships (organization_id, user_id),
  CONSTRAINT lead_routing_cursor_is_member FOREIGN KEY (organization_id, round_robin_cursor)
    REFERENCES memberships (organization_id, user_id)
);

DROP TRIGGER IF EXISTS lead_routing_rules_set_updated_at ON lead_routing_rules;
CREATE TRIGGER lead_routing_rules_set_updated_at
  BEFORE UPDATE ON lead_routing_rules
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE lead_routing_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS lead_routing_rules_tenant ON lead_routing_rules;
CREATE POLICY lead_routing_rules_tenant ON lead_routing_rules
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON lead_routing_rules TO nexa_app;

-- ---------------------------------------------------------------------------
-- CRM conversations (unified inbox threads)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS crm_conversations (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id           uuid        NOT NULL,
  channel             text        NOT NULL DEFAULT 'manual',
  subject             text,
  assigned_agent_id   text,
  last_message_at     timestamptz NOT NULL DEFAULT now(),
  last_message_preview text,
  unread_count        integer     NOT NULL DEFAULT 0,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT crm_conversations_channel_valid CHECK (
    channel IN ('manual', 'whatsapp', 'email', 'marketplace')
  ),
  CONSTRAINT crm_conversations_unread_non_negative CHECK (unread_count >= 0),
  CONSTRAINT crm_conversations_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT crm_conversations_agent_is_member FOREIGN KEY (organization_id, assigned_agent_id)
    REFERENCES memberships (organization_id, user_id),
  CONSTRAINT crm_conversations_org_id_unique UNIQUE (organization_id, id)
);

CREATE INDEX IF NOT EXISTS crm_conversations_org_inbox_idx
  ON crm_conversations (organization_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS crm_conversations_org_client_idx
  ON crm_conversations (organization_id, client_id);

DROP TRIGGER IF EXISTS crm_conversations_set_updated_at ON crm_conversations;
CREATE TRIGGER crm_conversations_set_updated_at
  BEFORE UPDATE ON crm_conversations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS crm_messages (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  conversation_id     uuid        NOT NULL,
  direction           text        NOT NULL,
  body                text        NOT NULL,
  author_user_id      text        REFERENCES users (id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT crm_messages_direction_valid CHECK (direction IN ('inbound', 'outbound')),
  CONSTRAINT crm_messages_body_present CHECK (length(btrim(body)) > 0),
  CONSTRAINT crm_messages_conversation_same_org FOREIGN KEY (organization_id, conversation_id)
    REFERENCES crm_conversations (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS crm_messages_conversation_time_idx
  ON crm_messages (organization_id, conversation_id, created_at);

ALTER TABLE crm_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS crm_conversations_tenant ON crm_conversations;
CREATE POLICY crm_conversations_tenant ON crm_conversations
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS crm_messages_tenant ON crm_messages;
CREATE POLICY crm_messages_tenant ON crm_messages
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON crm_conversations TO nexa_app;
GRANT SELECT, INSERT ON crm_messages TO nexa_app;

-- ---------------------------------------------------------------------------
-- Owner portal (read-only property stats for landlords)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS owner_portal_links (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  property_id         uuid        NOT NULL,
  token_hash          text        NOT NULL,
  label               text,
  expires_at          timestamptz,
  revoked_at          timestamptz,
  created_by_id       text        REFERENCES users (id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT owner_portal_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS owner_portal_token_hash_idx ON owner_portal_links (token_hash);
CREATE INDEX IF NOT EXISTS owner_portal_org_property_idx
  ON owner_portal_links (organization_id, property_id);

ALTER TABLE owner_portal_links ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS owner_portal_links_tenant ON owner_portal_links;
CREATE POLICY owner_portal_links_tenant ON owner_portal_links
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON owner_portal_links TO nexa_app;

-- ---------------------------------------------------------------------------
-- Buyer shortlists (shared curated lists)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS buyer_shortlists (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id           uuid        NOT NULL,
  title               text        NOT NULL DEFAULT 'Shortlist',
  token_hash          text        NOT NULL,
  expires_at          timestamptz,
  revoked_at          timestamptz,
  created_by_id       text        REFERENCES users (id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT buyer_shortlists_title_present CHECK (length(btrim(title)) > 0),
  CONSTRAINT buyer_shortlists_client_same_org FOREIGN KEY (organization_id, client_id)
    REFERENCES clients (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT buyer_shortlists_org_id_unique UNIQUE (organization_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS buyer_shortlists_token_hash_idx ON buyer_shortlists (token_hash);

CREATE TABLE IF NOT EXISTS buyer_shortlist_items (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  shortlist_id        uuid        NOT NULL,
  property_id         uuid        NOT NULL,
  sort_order          integer     NOT NULL DEFAULT 0,
  buyer_feedback      text,
  interest            text        NOT NULL DEFAULT 'unknown',

  CONSTRAINT buyer_shortlist_interest_valid CHECK (
    interest IN ('unknown', 'interested', 'maybe', 'pass')
  ),
  CONSTRAINT buyer_shortlist_items_unique UNIQUE (organization_id, shortlist_id, property_id),
  CONSTRAINT buyer_shortlist_items_shortlist_org FOREIGN KEY (organization_id, shortlist_id)
    REFERENCES buyer_shortlists (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT buyer_shortlist_items_property_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE buyer_shortlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE buyer_shortlist_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS buyer_shortlists_tenant ON buyer_shortlists;
CREATE POLICY buyer_shortlists_tenant ON buyer_shortlists
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS buyer_shortlist_items_tenant ON buyer_shortlist_items;
CREATE POLICY buyer_shortlist_items_tenant ON buyer_shortlist_items
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON buyer_shortlists TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON buyer_shortlist_items TO nexa_app;

-- ---------------------------------------------------------------------------
-- Deal commission splits
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS deal_commission_splits (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  deal_id             uuid        NOT NULL,
  user_id             text        NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  role_label          text        NOT NULL DEFAULT 'agent',
  split_percent       numeric(6, 3) NOT NULL,
  split_amount        numeric(14, 2),
  payout_status       text        NOT NULL DEFAULT 'pending',

  CONSTRAINT deal_commission_splits_percent_range CHECK (
    split_percent > 0 AND split_percent <= 100
  ),
  CONSTRAINT deal_commission_splits_payout_valid CHECK (
    payout_status IN ('pending', 'approved', 'paid')
  ),
  CONSTRAINT deal_commission_splits_deal_org FOREIGN KEY (organization_id, deal_id)
    REFERENCES deals (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT deal_commission_splits_member FOREIGN KEY (organization_id, user_id)
    REFERENCES memberships (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS deal_commission_splits_deal_idx
  ON deal_commission_splits (organization_id, deal_id);

ALTER TABLE deal_commission_splits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS deal_commission_splits_tenant ON deal_commission_splits;
CREATE POLICY deal_commission_splits_tenant ON deal_commission_splits
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON deal_commission_splits TO nexa_app;

-- ---------------------------------------------------------------------------
-- Document templates
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS document_templates (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  slug                text        NOT NULL,
  title               text        NOT NULL,
  body_markdown       text        NOT NULL,
  category            text        NOT NULL DEFAULT 'general',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT document_templates_slug_org_unique UNIQUE (organization_id, slug),
  CONSTRAINT document_templates_title_present CHECK (length(btrim(title)) > 0)
);

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS document_templates_tenant ON document_templates;
CREATE POLICY document_templates_tenant ON document_templates
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON document_templates TO nexa_app;

-- Activity types for inbox logging
ALTER TABLE activities DROP CONSTRAINT IF EXISTS activities_type_valid;
ALTER TABLE activities
  ADD CONSTRAINT activities_type_valid CHECK (
    type IN (
      'client_created', 'stage_changed', 'assigned', 'unassigned',
      'details_updated', 'note_added', 'task_created', 'task_completed',
      'call', 'email', 'meeting', 'viewing', 'marketplace_inquiry',
      'deal_created', 'deal_status_changed', 'deal_closed', 'deal_cancelled',
      'inbox_message'
    )
  );
