-- Phase 21: Verified experiences — marketplace viewings linkage + reviews & reputation.

-- ---------------------------------------------------------------------------
-- Extend viewings for marketplace lifecycle
-- ---------------------------------------------------------------------------

ALTER TABLE viewings
  ADD COLUMN IF NOT EXISTS marketplace_user_id text REFERENCES users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'crm',
  ADD COLUMN IF NOT EXISTS requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS request_message text,
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancelled_by_party text,
  ADD COLUMN IF NOT EXISTS cancellation_reason text;

ALTER TABLE viewings DROP CONSTRAINT IF EXISTS viewings_status_valid;
ALTER TABLE viewings
  ADD CONSTRAINT viewings_status_valid CHECK (
    status IN (
      'requested',
      'scheduled',
      'confirmed',
      'rescheduled',
      'completed',
      'cancelled',
      'cancelled_by_user',
      'cancelled_by_agency',
      'no_show',
      'disputed'
    )
  );

ALTER TABLE viewings DROP CONSTRAINT IF EXISTS viewings_source_valid;
ALTER TABLE viewings
  ADD CONSTRAINT viewings_source_valid CHECK (
    source IN ('crm', 'marketplace', 'agency_manual')
  );

ALTER TABLE viewings DROP CONSTRAINT IF EXISTS viewings_cancelled_by_party_valid;
ALTER TABLE viewings
  ADD CONSTRAINT viewings_cancelled_by_party_valid CHECK (
    cancelled_by_party IS NULL OR cancelled_by_party IN ('user', 'agency', 'system')
  );

CREATE INDEX IF NOT EXISTS viewings_marketplace_user_idx
  ON viewings (marketplace_user_id, status)
  WHERE marketplace_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS viewings_org_property_status_idx
  ON viewings (organization_id, property_id, status);

ALTER TABLE viewings DROP CONSTRAINT IF EXISTS viewings_org_id_unique;
ALTER TABLE viewings
  ADD CONSTRAINT viewings_org_id_unique UNIQUE (organization_id, id);

COMMENT ON COLUMN viewings.marketplace_user_id IS
  'Authenticated marketplace user who requested or owns this viewing experience.';

-- ---------------------------------------------------------------------------
-- Self-reported visit verification (agency must confirm)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS visit_verification_claims (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  property_id         uuid        NOT NULL,
  claimant_user_id    text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  status              text        NOT NULL DEFAULT 'pending',
  message             text,
  viewing_id          uuid,
  reviewed_by_id      text        REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at         timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT visit_claims_status_valid CHECK (
    status IN ('pending', 'confirmed', 'rejected')
  ),
  CONSTRAINT visit_claims_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT visit_claims_viewing_same_org FOREIGN KEY (organization_id, viewing_id)
    REFERENCES viewings (organization_id, id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS visit_claims_user_property_pending_idx
  ON visit_verification_claims (claimant_user_id, property_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS visit_claims_org_status_idx
  ON visit_verification_claims (organization_id, status, created_at DESC);

DROP TRIGGER IF EXISTS visit_verification_claims_set_updated_at ON visit_verification_claims;
CREATE TRIGGER visit_verification_claims_set_updated_at
  BEFORE UPDATE ON visit_verification_claims
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE visit_verification_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS visit_verification_claims_tenant ON visit_verification_claims;
CREATE POLICY visit_verification_claims_tenant ON visit_verification_claims
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON visit_verification_claims TO nexa_app;

-- ---------------------------------------------------------------------------
-- Review invitations (single-use tokens)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS review_invitations (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  viewing_id          uuid        NOT NULL,
  reviewer_user_id    text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash          text        NOT NULL UNIQUE,
  expires_at          timestamptz NOT NULL,
  consumed_at         timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT review_invitations_viewing_same_org FOREIGN KEY (organization_id, viewing_id)
    REFERENCES viewings (organization_id, id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS review_invitations_viewing_unique
  ON review_invitations (viewing_id);

CREATE INDEX IF NOT EXISTS review_invitations_reviewer_idx
  ON review_invitations (reviewer_user_id, created_at DESC);

ALTER TABLE review_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS review_invitations_tenant ON review_invitations;
CREATE POLICY review_invitations_tenant ON review_invitations
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE ON review_invitations TO nexa_app;

-- ---------------------------------------------------------------------------
-- Experience reviews (property / agency / agent)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS experience_reviews (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id       text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  property_id           uuid        NOT NULL,
  viewing_id            uuid        NOT NULL,
  reviewer_user_id      text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  subject_type          text        NOT NULL,
  agent_id              text        REFERENCES users (id) ON DELETE SET NULL,
  verification_status   text        NOT NULL,
  moderation_status     text        NOT NULL DEFAULT 'published',
  overall_rating        smallint    NOT NULL,
  category_ratings      jsonb       NOT NULL DEFAULT '{}',
  body                  text,
  reviewer_display_name text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT experience_reviews_subject_valid CHECK (
    subject_type IN ('property', 'agency', 'agent')
  ),
  CONSTRAINT experience_reviews_verification_valid CHECK (
    verification_status IN ('verified_viewing', 'agency_confirmed', 'unverified')
  ),
  CONSTRAINT experience_reviews_moderation_valid CHECK (
    moderation_status IN ('published', 'pending', 'hidden', 'removed')
  ),
  CONSTRAINT experience_reviews_rating_valid CHECK (
    overall_rating >= 1 AND overall_rating <= 5
  ),
  CONSTRAINT experience_reviews_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT experience_reviews_viewing_same_org FOREIGN KEY (organization_id, viewing_id)
    REFERENCES viewings (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT experience_reviews_one_per_viewing_subject UNIQUE (viewing_id, subject_type)
);

CREATE INDEX IF NOT EXISTS experience_reviews_property_public_idx
  ON experience_reviews (property_id, moderation_status, verification_status, created_at DESC);

CREATE INDEX IF NOT EXISTS experience_reviews_org_public_idx
  ON experience_reviews (organization_id, subject_type, moderation_status, created_at DESC);

CREATE INDEX IF NOT EXISTS experience_reviews_agent_public_idx
  ON experience_reviews (agent_id, moderation_status, created_at DESC)
  WHERE agent_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS experience_reviews_reviewer_idx
  ON experience_reviews (reviewer_user_id, created_at DESC);

DROP TRIGGER IF EXISTS experience_reviews_set_updated_at ON experience_reviews;
CREATE TRIGGER experience_reviews_set_updated_at
  BEFORE UPDATE ON experience_reviews
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE experience_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS experience_reviews_tenant ON experience_reviews;
CREATE POLICY experience_reviews_tenant ON experience_reviews
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS experience_reviews_marketplace_public_read ON experience_reviews;
CREATE POLICY experience_reviews_marketplace_public_read ON experience_reviews
  FOR SELECT
  USING (
    app_marketplace_public_read()
    AND moderation_status = 'published'
    AND verification_status IN ('verified_viewing', 'agency_confirmed')
  );

GRANT SELECT, INSERT, UPDATE ON experience_reviews TO nexa_app;

-- ---------------------------------------------------------------------------
-- Agency responses (no delete on reviews)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS review_responses (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  review_id           uuid        NOT NULL REFERENCES experience_reviews (id) ON DELETE CASCADE,
  responder_user_id   text        NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  body                text        NOT NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT review_responses_body_present CHECK (length(btrim(body)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS review_responses_review_unique ON review_responses (review_id);

DROP TRIGGER IF EXISTS review_responses_set_updated_at ON review_responses;
CREATE TRIGGER review_responses_set_updated_at
  BEFORE UPDATE ON review_responses
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE review_responses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS review_responses_tenant ON review_responses;
CREATE POLICY review_responses_tenant ON review_responses
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS review_responses_marketplace_public_read ON review_responses;
CREATE POLICY review_responses_marketplace_public_read ON review_responses
  FOR SELECT
  USING (app_marketplace_public_read());

GRANT SELECT, INSERT, UPDATE ON review_responses TO nexa_app;

-- ---------------------------------------------------------------------------
-- Review reports & moderation audit
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS review_reports (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  review_id           uuid        NOT NULL REFERENCES experience_reviews (id) ON DELETE CASCADE,
  reporter_user_id    text        REFERENCES users (id) ON DELETE SET NULL,
  reason              text        NOT NULL,
  details             text,
  status              text        NOT NULL DEFAULT 'pending',
  resolved_by_id      text        REFERENCES users (id) ON DELETE SET NULL,
  resolved_at         timestamptz,
  resolution_note     text,
  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT review_reports_reason_valid CHECK (
    reason IN ('fake', 'offensive', 'spam', 'personal_info', 'not_experience', 'harassment', 'other')
  ),
  CONSTRAINT review_reports_status_valid CHECK (
    status IN ('pending', 'resolved', 'dismissed')
  )
);

CREATE INDEX IF NOT EXISTS review_reports_org_status_idx
  ON review_reports (organization_id, status, created_at DESC);

ALTER TABLE review_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS review_reports_tenant ON review_reports;
CREATE POLICY review_reports_tenant ON review_reports
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE ON review_reports TO nexa_app;

CREATE TABLE IF NOT EXISTS review_moderation_events (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  review_id           uuid        NOT NULL REFERENCES experience_reviews (id) ON DELETE CASCADE,
  actor_user_id       text        REFERENCES users (id) ON DELETE SET NULL,
  action              text        NOT NULL,
  note                text,
  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT review_moderation_action_valid CHECK (
    action IN ('hide', 'restore', 'remove', 'dismiss_report', 'resolve_report')
  )
);

CREATE INDEX IF NOT EXISTS review_moderation_events_review_idx
  ON review_moderation_events (review_id, created_at DESC);

ALTER TABLE review_moderation_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS review_moderation_events_tenant ON review_moderation_events;
CREATE POLICY review_moderation_events_tenant ON review_moderation_events
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT ON review_moderation_events TO nexa_app;
