-- Phase 38: platform administration, listing moderation, reports, promotions, payments.

-- ---------------------------------------------------------------------------
-- Platform staff (Shtepit operators — not org roles)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS platform_staff (
  user_id     text        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  role        text        NOT NULL DEFAULT 'moderator',
  created_at  timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT platform_staff_role_valid CHECK (
    role IN ('super_admin', 'moderator', 'finance')
  )
);

GRANT SELECT, INSERT, UPDATE, DELETE ON platform_staff TO nexa_app;

-- ---------------------------------------------------------------------------
-- User / agency moderation fields
-- ---------------------------------------------------------------------------

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS suspended_at timestamptz,
  ADD COLUMN IF NOT EXISTS suspension_reason text;

ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS agency_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS agency_suspension_reason text;

ALTER TABLE organizations
  DROP CONSTRAINT IF EXISTS organizations_agency_status_valid;
ALTER TABLE organizations
  ADD CONSTRAINT organizations_agency_status_valid CHECK (
    agency_status IN ('pending', 'active', 'suspended')
  );

UPDATE organizations SET agency_status = 'active' WHERE agency_status IS NULL;

-- ---------------------------------------------------------------------------
-- Property listing moderation
-- ---------------------------------------------------------------------------

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS listing_moderation_status text NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS moderation_rejected_reason text,
  ADD COLUMN IF NOT EXISTS moderated_at timestamptz,
  ADD COLUMN IF NOT EXISTS moderated_by_id text REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE properties
  DROP CONSTRAINT IF EXISTS properties_listing_moderation_valid;
ALTER TABLE properties
  ADD CONSTRAINT properties_listing_moderation_valid CHECK (
    listing_moderation_status IN ('draft', 'pending_review', 'approved', 'rejected', 'suspended')
  );

CREATE INDEX IF NOT EXISTS properties_listing_moderation_idx
  ON properties (listing_moderation_status, updated_at DESC);

-- Existing live marketplace listings remain public.
UPDATE properties
SET listing_moderation_status = 'approved'
WHERE status = 'active' AND marketplace_visible = true;

UPDATE properties
SET listing_moderation_status = 'draft'
WHERE listing_moderation_status IS DISTINCT FROM 'approved'
  AND status = 'draft';

UPDATE properties
SET listing_moderation_status = 'pending_review'
WHERE status = 'active'
  AND listing_moderation_status NOT IN ('approved', 'rejected', 'suspended');

CREATE TABLE IF NOT EXISTS property_moderation_events (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id     uuid        NOT NULL,
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  actor_user_id   text        REFERENCES users (id) ON DELETE SET NULL,
  action          text        NOT NULL,
  from_status     text,
  to_status       text,
  reason          text,
  created_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT property_moderation_action_valid CHECK (
    action IN (
      'submitted', 'approved', 'rejected', 'suspended', 'restored', 'edited', 'deleted'
    )
  )
);

CREATE INDEX IF NOT EXISTS property_moderation_events_property_idx
  ON property_moderation_events (property_id, created_at DESC);

GRANT SELECT, INSERT ON property_moderation_events TO nexa_app;

-- ---------------------------------------------------------------------------
-- Public listing reports
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS platform_listing_reports (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id     uuid        NOT NULL,
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  reporter_user_id text       REFERENCES users (id) ON DELETE SET NULL,
  reporter_email  text,
  category        text        NOT NULL,
  details         text,
  status          text        NOT NULL DEFAULT 'open',
  resolution_note text,
  resolved_by_id  text        REFERENCES users (id) ON DELETE SET NULL,
  resolved_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT platform_listing_reports_category_valid CHECK (
    category IN ('fake', 'incorrect_price', 'duplicate', 'inappropriate', 'fraud', 'other')
  ),
  CONSTRAINT platform_listing_reports_status_valid CHECK (
    status IN ('open', 'in_review', 'resolved', 'dismissed')
  )
);

CREATE INDEX IF NOT EXISTS platform_listing_reports_status_idx
  ON platform_listing_reports (status, created_at DESC);

DROP TRIGGER IF EXISTS platform_listing_reports_set_updated_at ON platform_listing_reports;
CREATE TRIGGER platform_listing_reports_set_updated_at
  BEFORE UPDATE ON platform_listing_reports
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

GRANT SELECT, INSERT, UPDATE ON platform_listing_reports TO nexa_app;

-- ---------------------------------------------------------------------------
-- Platform audit (cross-tenant admin actions)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS platform_audit_events (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id   text        REFERENCES users (id) ON DELETE SET NULL,
  action          text        NOT NULL,
  resource_type   text        NOT NULL,
  resource_id     text,
  metadata        jsonb       NOT NULL DEFAULT '{}',
  ip_address      text,
  user_agent      text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS platform_audit_events_created_idx
  ON platform_audit_events (created_at DESC);

GRANT SELECT, INSERT ON platform_audit_events TO nexa_app;

-- ---------------------------------------------------------------------------
-- Promotion packages & orders
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS promotion_packages (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            text        NOT NULL UNIQUE,
  name            text        NOT NULL,
  description     text,
  price_cents     integer     NOT NULL CHECK (price_cents >= 0),
  currency        text        NOT NULL DEFAULT 'EUR',
  duration_days   integer     NOT NULL CHECK (duration_days > 0),
  tier            text        NOT NULL,
  features        jsonb       NOT NULL DEFAULT '[]',
  active          boolean     NOT NULL DEFAULT true,
  sort_order      integer     NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT promotion_packages_tier_valid CHECK (
    tier IN ('featured', 'premium', 'homepage_featured', 'location_boost', 'extended_duration')
  )
);

DROP TRIGGER IF EXISTS promotion_packages_set_updated_at ON promotion_packages;
CREATE TRIGGER promotion_packages_set_updated_at
  BEFORE UPDATE ON promotion_packages
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

GRANT SELECT, INSERT, UPDATE ON promotion_packages TO nexa_app;

CREATE TABLE IF NOT EXISTS promotion_orders (
  id                      uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id              uuid        NOT NULL REFERENCES promotion_packages (id),
  property_id             uuid        NOT NULL,
  organization_id         text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  purchaser_user_id       text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  status                  text        NOT NULL DEFAULT 'pending_payment',
  amount_cents            integer     NOT NULL CHECK (amount_cents >= 0),
  currency                text        NOT NULL DEFAULT 'EUR',
  payment_provider        text,
  provider_checkout_id    text,
  provider_payment_intent text,
  provider_reference      text,
  paid_at                 timestamptz,
  activated_at            timestamptz,
  expires_at              timestamptz,
  refund_status           text,
  refund_reference        text,
  metadata                jsonb       NOT NULL DEFAULT '{}',
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT promotion_orders_status_valid CHECK (
    status IN ('pending_payment', 'paid', 'failed', 'cancelled', 'refunded')
  )
);

CREATE INDEX IF NOT EXISTS promotion_orders_status_idx
  ON promotion_orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS promotion_orders_property_idx
  ON promotion_orders (property_id, created_at DESC);

DROP TRIGGER IF EXISTS promotion_orders_set_updated_at ON promotion_orders;
CREATE TRIGGER promotion_orders_set_updated_at
  BEFORE UPDATE ON promotion_orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

GRANT SELECT, INSERT, UPDATE ON promotion_orders TO nexa_app;

CREATE TABLE IF NOT EXISTS property_promotions (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id     uuid        NOT NULL,
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  order_id        uuid        NOT NULL REFERENCES promotion_orders (id) ON DELETE CASCADE,
  tier            text        NOT NULL,
  city            text,
  starts_at       timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL,
  active          boolean     NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS property_promotions_active_idx
  ON property_promotions (active, expires_at DESC);
CREATE INDEX IF NOT EXISTS property_promotions_property_idx
  ON property_promotions (property_id, active);

GRANT SELECT, INSERT, UPDATE ON property_promotions TO nexa_app;

INSERT INTO promotion_packages (slug, name, description, price_cents, duration_days, tier, features, sort_order)
VALUES
  (
    'featured-14',
    'Featured listing (14 days)',
    'Highlight in search results and category rails.',
    2900,
    14,
    'featured',
    '["search_boost","featured_badge"]'::jsonb,
    10
  ),
  (
    'premium-30',
    'Premium listing (30 days)',
    'Top placement, premium badge, and priority in matchers.',
    7900,
    30,
    'premium',
    '["search_boost","premium_badge","matcher_priority"]'::jsonb,
    20
  ),
  (
    'homepage-7',
    'Homepage spotlight (7 days)',
    'Featured on the Shtëpit homepage carousel.',
    14900,
    7,
    'homepage_featured',
    '["homepage_rail","featured_badge"]'::jsonb,
    30
  )
ON CONFLICT (slug) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Marketplace public read requires approved moderation
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS properties_marketplace_public_read ON properties;
CREATE POLICY properties_marketplace_public_read ON properties
  FOR SELECT
  USING (
    app_marketplace_public_read()
    AND status = 'active'
    AND marketplace_visible = true
    AND listing_moderation_status = 'approved'
    AND EXISTS (
      SELECT 1 FROM organization_marketplace_settings s
      WHERE s.organization_id = properties.organization_id
        AND s.enabled = true
    )
    AND EXISTS (
      SELECT 1 FROM organizations o
      WHERE o.id = properties.organization_id
        AND o.agency_status = 'active'
    )
  );