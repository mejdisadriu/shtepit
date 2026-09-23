-- Phase 5b: anonymous marketplace saved searches + match alerts.

CREATE TABLE IF NOT EXISTS marketplace_saved_searches (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  email               text        NOT NULL,
  criteria            jsonb       NOT NULL,
  status              text        NOT NULL DEFAULT 'pending',
  confirm_token_hash  text,
  confirm_expires_at  timestamptz,
  manage_token_hash   text        NOT NULL,
  confirmed_at        timestamptz,
  unsubscribed_at     timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT marketplace_saved_searches_status_valid CHECK (
    status IN ('pending', 'active', 'unsubscribed')
  )
);

CREATE INDEX IF NOT EXISTS marketplace_saved_searches_email_idx
  ON marketplace_saved_searches (lower(email));

CREATE INDEX IF NOT EXISTS marketplace_saved_searches_active_idx
  ON marketplace_saved_searches (status)
  WHERE status = 'active';

DROP TRIGGER IF EXISTS marketplace_saved_searches_set_updated_at ON marketplace_saved_searches;
CREATE TRIGGER marketplace_saved_searches_set_updated_at
  BEFORE UPDATE ON marketplace_saved_searches
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

GRANT SELECT, INSERT, UPDATE, DELETE ON marketplace_saved_searches TO nexa_app;

-- ---------------------------------------------------------------------------
-- Alert log (analytics hook — no dashboard yet)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS marketplace_saved_search_alerts (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  saved_search_id  uuid        NOT NULL REFERENCES marketplace_saved_searches (id) ON DELETE CASCADE,
  property_id      uuid        NOT NULL,
  organization_id  text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  score            numeric(5, 2) NOT NULL,
  explanation      jsonb       NOT NULL,
  emailed_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT marketplace_saved_search_alerts_unique UNIQUE (saved_search_id, property_id)
);

CREATE INDEX IF NOT EXISTS marketplace_saved_search_alerts_property_idx
  ON marketplace_saved_search_alerts (property_id, organization_id);

GRANT SELECT, INSERT ON marketplace_saved_search_alerts TO nexa_app;

-- ---------------------------------------------------------------------------
-- Save-search rate limiting (global)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS marketplace_saved_search_attempts (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash     text        NOT NULL,
  email_hash  text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS marketplace_saved_search_attempts_rate_idx
  ON marketplace_saved_search_attempts (ip_hash, email_hash, created_at DESC);

GRANT SELECT, INSERT ON marketplace_saved_search_attempts TO nexa_app;
