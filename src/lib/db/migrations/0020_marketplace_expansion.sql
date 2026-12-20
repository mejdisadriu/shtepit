-- Advanced marketplace: visibility, promotions, market data, content, developments, trust.

-- ---------------------------------------------------------------------------
-- Property listing visibility & promotion (denormalized for browse sort)
-- ---------------------------------------------------------------------------

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS listing_visibility text NOT NULL DEFAULT 'public';

ALTER TABLE properties DROP CONSTRAINT IF EXISTS properties_listing_visibility_valid;
ALTER TABLE properties
  ADD CONSTRAINT properties_listing_visibility_valid CHECK (
    listing_visibility IN ('public', 'exclusive', 'limited')
  );

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS is_luxury boolean NOT NULL DEFAULT false;

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS promoted_until timestamptz;

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS promotion_kind text;

ALTER TABLE properties DROP CONSTRAINT IF EXISTS properties_promotion_kind_valid;
ALTER TABLE properties
  ADD CONSTRAINT properties_promotion_kind_valid CHECK (
    promotion_kind IS NULL
    OR promotion_kind IN ('featured', 'premium', 'homepage', 'location')
  );

CREATE INDEX IF NOT EXISTS properties_marketplace_promoted_idx
  ON properties (promoted_until DESC)
  WHERE status = 'active'
    AND marketplace_visible = true
    AND promoted_until IS NOT NULL;

CREATE INDEX IF NOT EXISTS properties_listing_visibility_idx
  ON properties (listing_visibility)
  WHERE status = 'active' AND marketplace_visible = true;

COMMENT ON COLUMN properties.listing_visibility IS
  'public = normal marketplace; exclusive = exclusive section; limited = reduced public detail.';

-- ---------------------------------------------------------------------------
-- Price snapshots for market trends (asking prices only)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS marketplace_price_snapshots (
  id              uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id     uuid           NOT NULL,
  organization_id text           NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  price           numeric(14, 2) NOT NULL,
  currency        text           NOT NULL DEFAULT 'EUR',
  city            text,
  neighborhood    text,
  property_type   text,
  transaction_type text          NOT NULL,
  size_sqm        numeric(12, 2),
  captured_at     timestamptz    NOT NULL DEFAULT now(),

  CONSTRAINT marketplace_price_snapshots_org_property_fk FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS marketplace_price_snapshots_geo_idx
  ON marketplace_price_snapshots (lower(trim(city)), transaction_type, captured_at DESC);

CREATE INDEX IF NOT EXISTS marketplace_price_snapshots_property_idx
  ON marketplace_price_snapshots (property_id, captured_at DESC);

GRANT SELECT, INSERT ON marketplace_price_snapshots TO nexa_app;

-- ---------------------------------------------------------------------------
-- Editorial / knowledge center
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS marketplace_articles (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         text        NOT NULL UNIQUE,
  title        text        NOT NULL,
  summary      text,
  body_md      text        NOT NULL,
  category     text        NOT NULL DEFAULT 'guide',
  tags         text[]      NOT NULL DEFAULT '{}',
  locale       text        NOT NULL DEFAULT 'sq',
  published    boolean     NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS marketplace_articles_published_idx
  ON marketplace_articles (published, published_at DESC);

DROP TRIGGER IF EXISTS marketplace_articles_set_updated_at ON marketplace_articles;
CREATE TRIGGER marketplace_articles_set_updated_at
  BEFORE UPDATE ON marketplace_articles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

GRANT SELECT ON marketplace_articles TO nexa_app;

-- ---------------------------------------------------------------------------
-- Promotion packages (admin-configured; payment activates row in listing_promotions)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS marketplace_promotion_packages (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  code          text        NOT NULL UNIQUE,
  name          text        NOT NULL,
  description   text,
  promotion_kind text       NOT NULL,
  duration_days integer     NOT NULL,
  price_cents   integer     NOT NULL,
  currency      text        NOT NULL DEFAULT 'EUR',
  active        boolean     NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT marketplace_promotion_packages_kind_valid CHECK (
    promotion_kind IN ('featured', 'premium', 'homepage', 'location')
  )
);

DROP TRIGGER IF EXISTS marketplace_promotion_packages_set_updated_at ON marketplace_promotion_packages;
CREATE TRIGGER marketplace_promotion_packages_set_updated_at
  BEFORE UPDATE ON marketplace_promotion_packages
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

GRANT SELECT ON marketplace_promotion_packages TO nexa_app;

CREATE TABLE IF NOT EXISTS marketplace_listing_promotions (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  property_id     uuid        NOT NULL,
  package_id      uuid        NOT NULL REFERENCES marketplace_promotion_packages (id),
  payment_status  text        NOT NULL DEFAULT 'pending',
  starts_at       timestamptz,
  ends_at         timestamptz,
  external_ref    text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT marketplace_listing_promotions_payment_valid CHECK (
    payment_status IN ('pending', 'paid', 'failed', 'refunded')
  ),
  CONSTRAINT marketplace_listing_promotions_org_property_fk FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS marketplace_listing_promotions_property_idx
  ON marketplace_listing_promotions (organization_id, property_id, created_at DESC);

DROP TRIGGER IF EXISTS marketplace_listing_promotions_set_updated_at ON marketplace_listing_promotions;
CREATE TRIGGER marketplace_listing_promotions_set_updated_at
  BEFORE UPDATE ON marketplace_listing_promotions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE marketplace_listing_promotions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS marketplace_listing_promotions_tenant ON marketplace_listing_promotions;
CREATE POLICY marketplace_listing_promotions_tenant ON marketplace_listing_promotions
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE ON marketplace_listing_promotions TO nexa_app;

-- ---------------------------------------------------------------------------
-- Listing reports (trust)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS marketplace_listing_reports (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id     uuid        NOT NULL,
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  reason          text        NOT NULL,
  details         text,
  reporter_email  text,
  ip_hash         text,
  status          text        NOT NULL DEFAULT 'open',
  created_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT marketplace_listing_reports_status_valid CHECK (
    status IN ('open', 'reviewing', 'resolved', 'dismissed')
  )
);

CREATE INDEX IF NOT EXISTS marketplace_listing_reports_property_idx
  ON marketplace_listing_reports (property_id, created_at DESC);

GRANT SELECT, INSERT ON marketplace_listing_reports TO nexa_app;

-- ---------------------------------------------------------------------------
-- Valuation requests (saved estimates)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS marketplace_valuation_requests (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  email           text,
  city            text        NOT NULL,
  neighborhood    text,
  property_type   text        NOT NULL,
  transaction_type text       NOT NULL DEFAULT 'sale',
  size_sqm        numeric(12, 2),
  bedrooms        integer,
  bathrooms       numeric(4, 1),
  floor           integer,
  year_built      integer,
  condition       text,
  result_json     jsonb,
  sample_size     integer,
  created_at      timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON marketplace_valuation_requests TO nexa_app;

-- ---------------------------------------------------------------------------
-- New developments (org-scoped)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS property_developments (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  slug            text        NOT NULL,
  name            text        NOT NULL,
  developer_name  text,
  city            text        NOT NULL,
  neighborhood    text,
  description     text,
  status          text        NOT NULL DEFAULT 'draft',
  completion_eta  text,
  total_units     integer,
  marketplace_visible boolean NOT NULL DEFAULT false,
  latitude        numeric(10, 7),
  longitude       numeric(10, 7),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT property_developments_status_valid CHECK (
    status IN ('draft', 'published', 'archived')
  ),
  CONSTRAINT property_developments_org_slug_unique UNIQUE (organization_id, slug)
);

DROP TRIGGER IF EXISTS property_developments_set_updated_at ON property_developments;
CREATE TRIGGER property_developments_set_updated_at
  BEFORE UPDATE ON property_developments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE property_developments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS property_developments_tenant ON property_developments;
CREATE POLICY property_developments_tenant ON property_developments
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS property_developments_public_read ON property_developments;
CREATE POLICY property_developments_public_read ON property_developments
  FOR SELECT
  USING (app_marketplace_public_read() AND marketplace_visible = true AND status = 'published');

CREATE INDEX IF NOT EXISTS property_developments_public_idx
  ON property_developments (city, marketplace_visible)
  WHERE status = 'published';

GRANT SELECT, INSERT, UPDATE, DELETE ON property_developments TO nexa_app;

CREATE TABLE IF NOT EXISTS property_development_units (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  development_id  uuid        NOT NULL REFERENCES property_developments (id) ON DELETE CASCADE,
  label           text        NOT NULL,
  size_sqm        numeric(12, 2),
  bedrooms        integer,
  bathrooms       numeric(4, 1),
  floor           integer,
  price           numeric(14, 2),
  currency        text        NOT NULL DEFAULT 'EUR',
  availability    text        NOT NULL DEFAULT 'available',
  property_id     uuid,

  CONSTRAINT property_development_units_availability_valid CHECK (
    availability IN ('available', 'reserved', 'sold')
  ),
  CONSTRAINT property_development_units_org_property_fk FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE SET NULL
);

ALTER TABLE property_development_units ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS property_development_units_tenant ON property_development_units;
CREATE POLICY property_development_units_tenant ON property_development_units
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS property_development_units_public_read ON property_development_units;
CREATE POLICY property_development_units_public_read ON property_development_units
  FOR SELECT
  USING (
    app_marketplace_public_read()
    AND EXISTS (
      SELECT 1 FROM property_developments d
      WHERE d.id = development_id
        AND d.marketplace_visible = true
        AND d.status = 'published'
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON property_development_units TO nexa_app;

-- Seed default promotion packages (inactive payment until provider wired)
INSERT INTO marketplace_promotion_packages (code, name, description, promotion_kind, duration_days, price_cents, currency, active)
VALUES
  ('featured_14', 'Featured listing (14 days)', 'Higher visibility in search and category rails.', 'featured', 14, 2900, 'EUR', true),
  ('premium_30', 'Premium listing (30 days)', 'Premium card styling and placement.', 'premium', 30, 7900, 'EUR', true),
  ('homepage_7', 'Homepage spotlight (7 days)', 'Rotating homepage section.', 'homepage', 7, 14900, 'EUR', true)
ON CONFLICT (code) DO NOTHING;

-- Public read for asking-price history on listing pages
DROP POLICY IF EXISTS property_activities_marketplace_public_read ON property_activities;
CREATE POLICY property_activities_marketplace_public_read ON property_activities
  FOR SELECT
  USING (
    app_marketplace_public_read()
    AND type = 'price_changed'
    AND EXISTS (
      SELECT 1
      FROM properties p
      INNER JOIN organization_marketplace_settings s ON s.organization_id = p.organization_id
      WHERE p.organization_id = property_activities.organization_id
        AND p.id = property_activities.property_id
        AND p.status = 'active'
        AND p.marketplace_visible = true
        AND s.enabled = true
    )
  );