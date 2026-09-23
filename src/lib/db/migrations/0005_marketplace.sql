-- Phase 5a: public marketplace storefront + lead capture.

CREATE OR REPLACE FUNCTION app_marketplace_public_read() RETURNS boolean
  LANGUAGE sql
  STABLE
AS $$
  SELECT coalesce(nullif(current_setting('app.marketplace_public_read', true), ''), 'false') = 'true';
$$;

-- ---------------------------------------------------------------------------
-- Organization marketplace settings (opt-in, default OFF for all orgs)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS organization_marketplace_settings (
  organization_id       text        PRIMARY KEY REFERENCES organizations (id) ON DELETE CASCADE,
  enabled               boolean     NOT NULL DEFAULT false,
  public_contact_email  text,
  public_contact_phone  text,
  show_agency_name      boolean     NOT NULL DEFAULT true,
  show_logo             boolean     NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE organization_marketplace_settings IS
  'Per-agency public marketplace opt-in and contact details shown on listing pages.';

INSERT INTO organization_marketplace_settings (organization_id, enabled)
SELECT id, false FROM organizations
ON CONFLICT (organization_id) DO NOTHING;

DROP TRIGGER IF EXISTS organization_marketplace_settings_set_updated_at ON organization_marketplace_settings;
CREATE TRIGGER organization_marketplace_settings_set_updated_at
  BEFORE UPDATE ON organization_marketplace_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE organization_marketplace_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS organization_marketplace_settings_tenant ON organization_marketplace_settings;
CREATE POLICY organization_marketplace_settings_tenant ON organization_marketplace_settings
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS organization_marketplace_settings_public_read ON organization_marketplace_settings;
CREATE POLICY organization_marketplace_settings_public_read ON organization_marketplace_settings
  FOR SELECT
  USING (app_marketplace_public_read() AND enabled = true);

GRANT SELECT, INSERT, UPDATE, DELETE ON organization_marketplace_settings TO nexa_app;

-- ---------------------------------------------------------------------------
-- Property marketplace visibility
-- ---------------------------------------------------------------------------

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS marketplace_visible boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN properties.marketplace_visible IS
  'When false, an otherwise eligible Active listing is hidden from the public marketplace.';

CREATE INDEX IF NOT EXISTS properties_marketplace_public_idx
  ON properties (status, marketplace_visible, city, transaction_type, property_type)
  WHERE status = 'active' AND marketplace_visible = true;

CREATE INDEX IF NOT EXISTS properties_marketplace_price_idx
  ON properties (price)
  WHERE status = 'active' AND marketplace_visible = true;

-- ---------------------------------------------------------------------------
-- Lead → property link
-- ---------------------------------------------------------------------------

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS source_property_id uuid;

ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_source_property_same_org;
ALTER TABLE clients
  ADD CONSTRAINT clients_source_property_same_org FOREIGN KEY (organization_id, source_property_id)
    REFERENCES properties (organization_id, id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS clients_source_property_idx
  ON clients (organization_id, source_property_id)
  WHERE source_property_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- In-app notifications
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS notifications (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  user_id         text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type            text        NOT NULL,
  title           text        NOT NULL,
  body            text        NOT NULL,
  href            text,
  read_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT notifications_org_user_member FOREIGN KEY (organization_id, user_id)
    REFERENCES memberships (organization_id, user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
  ON notifications (organization_id, user_id, created_at DESC)
  WHERE read_at IS NULL;

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notifications_tenant ON notifications;
CREATE POLICY notifications_tenant ON notifications
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO nexa_app;

-- ---------------------------------------------------------------------------
-- Public inquiry rate limiting (global, not tenant-scoped)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS marketplace_inquiry_attempts (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash     text        NOT NULL,
  property_id uuid        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS marketplace_inquiry_attempts_rate_idx
  ON marketplace_inquiry_attempts (ip_hash, property_id, created_at DESC);

GRANT SELECT, INSERT ON marketplace_inquiry_attempts TO nexa_app;

-- Marketplace inquiry activity type
ALTER TABLE activities DROP CONSTRAINT IF EXISTS activities_type_valid;
ALTER TABLE activities
  ADD CONSTRAINT activities_type_valid CHECK (
    type IN (
      'client_created', 'stage_changed', 'assigned', 'unassigned',
      'details_updated', 'note_added', 'task_created', 'task_completed',
      'call', 'email', 'meeting', 'viewing', 'marketplace_inquiry'
    )
  );

-- ---------------------------------------------------------------------------
-- Public read policies (permissive OR with tenant isolation)
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS properties_marketplace_public_read ON properties;
CREATE POLICY properties_marketplace_public_read ON properties
  FOR SELECT
  USING (
    app_marketplace_public_read()
    AND status = 'active'
    AND marketplace_visible = true
    AND EXISTS (
      SELECT 1 FROM organization_marketplace_settings s
      WHERE s.organization_id = properties.organization_id
        AND s.enabled = true
    )
  );

DROP POLICY IF EXISTS organizations_marketplace_public_read ON organizations;
CREATE POLICY organizations_marketplace_public_read ON organizations
  FOR SELECT
  USING (
    app_marketplace_public_read()
    AND EXISTS (
      SELECT 1 FROM organization_marketplace_settings s
      WHERE s.organization_id = organizations.id
        AND s.enabled = true
    )
  );

DROP POLICY IF EXISTS property_media_marketplace_public_read ON property_media;
CREATE POLICY property_media_marketplace_public_read ON property_media
  FOR SELECT
  USING (
    app_marketplace_public_read()
    AND EXISTS (
      SELECT 1
      FROM properties p
      INNER JOIN organization_marketplace_settings s ON s.organization_id = p.organization_id
      WHERE p.organization_id = property_media.organization_id
        AND p.id = property_media.property_id
        AND p.status = 'active'
        AND p.marketplace_visible = true
        AND s.enabled = true
    )
  );

DROP POLICY IF EXISTS storage_objects_marketplace_public_read ON storage_objects;
CREATE POLICY storage_objects_marketplace_public_read ON storage_objects
  FOR SELECT
  USING (
    app_marketplace_public_read()
    AND EXISTS (
      SELECT 1
      FROM property_media pm
      INNER JOIN properties p ON p.organization_id = pm.organization_id AND p.id = pm.property_id
      INNER JOIN organization_marketplace_settings s ON s.organization_id = p.organization_id
      WHERE pm.storage_object_id = storage_objects.id
        AND pm.organization_id = storage_objects.organization_id
        AND p.status = 'active'
        AND p.marketplace_visible = true
        AND s.enabled = true
    )
  );
