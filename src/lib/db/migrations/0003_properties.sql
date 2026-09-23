-- Phase 3: properties, object storage metadata, media, documents, timeline.

-- ---------------------------------------------------------------------------
-- Storage metadata (bytes live in the configured storage driver)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS storage_objects (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,

  provider            text        NOT NULL DEFAULT 'local',
  storage_key         text        NOT NULL,
  bucket              text,
  original_filename   text,
  mime_type           text        NOT NULL,
  byte_size           bigint      NOT NULL CHECK (byte_size >= 0),
  checksum_sha256     text,

  created_by_id       text        REFERENCES users (id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT storage_objects_provider_valid CHECK (
    provider IN ('local', 's3', 'r2', 'supabase')
  ),
  CONSTRAINT storage_objects_org_id_unique UNIQUE (organization_id, id)
);

CREATE INDEX IF NOT EXISTS storage_objects_org_idx
  ON storage_objects (organization_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Properties
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS properties (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,

  title               text        NOT NULL,
  status              text        NOT NULL DEFAULT 'draft',
  transaction_type    text        NOT NULL DEFAULT 'sale',

  price               numeric(14, 2),
  currency            text        NOT NULL DEFAULT 'EUR',

  address_line1       text,
  address_line2       text,
  city                text,
  neighborhood        text,
  country             text        NOT NULL DEFAULT '',
  latitude            numeric(10, 7),
  longitude           numeric(10, 7),

  property_type       text,
  bedrooms            integer,
  bathrooms           numeric(4, 1),
  size_sqm            numeric(12, 2),
  floor               integer,
  year_built          integer,
  parking             text,
  furnished           boolean     NOT NULL DEFAULT false,
  amenities           text[]      NOT NULL DEFAULT '{}',
  description         text,

  listing_agent_id    text,
  internal_ref        text,

  published_at        timestamptz,
  archived_at         timestamptz,
  created_by_id       text        REFERENCES users (id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT properties_org_id_unique UNIQUE (organization_id, id),
  CONSTRAINT properties_status_valid CHECK (
    status IN ('draft', 'active', 'reserved', 'sold', 'rented', 'archived')
  ),
  CONSTRAINT properties_transaction_valid CHECK (
    transaction_type IN ('sale', 'rent')
  ),
  CONSTRAINT properties_title_present CHECK (length(btrim(title)) > 0),
  CONSTRAINT properties_price_non_negative CHECK (price IS NULL OR price >= 0),
  CONSTRAINT properties_bedrooms_non_negative CHECK (bedrooms IS NULL OR bedrooms >= 0),
  CONSTRAINT properties_bathrooms_non_negative CHECK (bathrooms IS NULL OR bathrooms >= 0),
  CONSTRAINT properties_size_non_negative CHECK (size_sqm IS NULL OR size_sqm >= 0),
  CONSTRAINT properties_agent_is_member FOREIGN KEY (organization_id, listing_agent_id)
    REFERENCES memberships (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS properties_org_status_idx
  ON properties (organization_id, status);
CREATE INDEX IF NOT EXISTS properties_org_city_idx
  ON properties (organization_id, city);
CREATE INDEX IF NOT EXISTS properties_org_price_idx
  ON properties (organization_id, price);
CREATE INDEX IF NOT EXISTS properties_org_updated_idx
  ON properties (organization_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS properties_title_trgm_idx
  ON properties USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS properties_city_trgm_idx
  ON properties USING gin (city gin_trgm_ops);
CREATE INDEX IF NOT EXISTS properties_address_trgm_idx
  ON properties USING gin (address_line1 gin_trgm_ops);

DROP TRIGGER IF EXISTS properties_set_updated_at ON properties;
CREATE TRIGGER properties_set_updated_at
  BEFORE UPDATE ON properties
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- Media & documents
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS property_media (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  property_id         uuid        NOT NULL,
  storage_object_id   uuid        NOT NULL,

  kind                text        NOT NULL DEFAULT 'image',
  caption             text,
  sort_order          integer     NOT NULL DEFAULT 0,
  is_cover            boolean     NOT NULL DEFAULT false,

  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT property_media_kind_valid CHECK (
    kind IN ('image', 'floorplan', 'video')
  ),
  CONSTRAINT property_media_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT property_media_object_same_org FOREIGN KEY (organization_id, storage_object_id)
    REFERENCES storage_objects (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS property_media_property_idx
  ON property_media (organization_id, property_id, sort_order);

CREATE TABLE IF NOT EXISTS property_documents (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  property_id         uuid        NOT NULL,
  storage_object_id   uuid        NOT NULL,

  label               text        NOT NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT property_documents_label_present CHECK (length(btrim(label)) > 0),
  CONSTRAINT property_documents_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE,
  CONSTRAINT property_documents_object_same_org FOREIGN KEY (organization_id, storage_object_id)
    REFERENCES storage_objects (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS property_documents_property_idx
  ON property_documents (organization_id, property_id);

-- ---------------------------------------------------------------------------
-- Property activity timeline
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS property_activities (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  property_id     uuid        NOT NULL,
  type            text        NOT NULL,
  summary         text        NOT NULL,
  detail          text,
  metadata        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  actor_user_id   text        REFERENCES users (id) ON DELETE SET NULL,
  occurred_at     timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT property_activities_type_valid CHECK (
    type IN (
      'property_created', 'details_updated', 'status_changed', 'archived',
      'restored', 'media_added', 'media_removed', 'document_added',
      'document_removed', 'price_changed'
    )
  ),
  CONSTRAINT property_activities_summary_present CHECK (length(btrim(summary)) > 0),
  CONSTRAINT property_activities_property_same_org FOREIGN KEY (organization_id, property_id)
    REFERENCES properties (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS property_activities_property_time_idx
  ON property_activities (organization_id, property_id, occurred_at DESC);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

ALTER TABLE storage_objects     ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties          ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_media      ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_documents  ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS storage_objects_tenant_isolation ON storage_objects;
CREATE POLICY storage_objects_tenant_isolation ON storage_objects
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS properties_tenant_isolation ON properties;
CREATE POLICY properties_tenant_isolation ON properties
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS property_media_tenant_isolation ON property_media;
CREATE POLICY property_media_tenant_isolation ON property_media
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS property_documents_tenant_isolation ON property_documents;
CREATE POLICY property_documents_tenant_isolation ON property_documents
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS property_activities_tenant_isolation ON property_activities;
CREATE POLICY property_activities_tenant_isolation ON property_activities
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

GRANT SELECT, INSERT, UPDATE, DELETE ON storage_objects     TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON properties          TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON property_media      TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON property_documents  TO nexa_app;
GRANT SELECT, INSERT ON property_activities TO nexa_app;
