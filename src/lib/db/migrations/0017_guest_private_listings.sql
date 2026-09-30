-- Guest private listings: private sellers can submit without login/signup.
-- Email confirmation publishes a private marketplace org + property.

CREATE TABLE IF NOT EXISTS guest_property_listings (
  id                        uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  status                    text        NOT NULL DEFAULT 'pending',

  contact_name              text        NOT NULL,
  contact_email             text        NOT NULL,
  contact_phone             text,
  whatsapp_phone            text,

  title                     text        NOT NULL,
  transaction_type          text        NOT NULL DEFAULT 'sale',
  price                     numeric(14, 2),
  currency                  text        NOT NULL DEFAULT 'EUR',
  address_line1             text,
  city                      text,
  neighborhood              text,
  country                   text        NOT NULL DEFAULT '',
  property_type             text,
  bedrooms                  integer,
  bathrooms                 numeric(4, 1),
  size_sqm                  numeric(12, 2),
  floor                     integer,
  furnished                 boolean     NOT NULL DEFAULT false,
  amenities                 text[]      NOT NULL DEFAULT '{}',
  description               text,

  confirm_token_hash        text,
  confirm_expires_at        timestamptz,
  manage_token_hash         text,

  organization_id           text        REFERENCES organizations (id) ON DELETE SET NULL,
  property_id               uuid,

  confirmed_at              timestamptz,
  revoked_at                timestamptz,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT guest_property_listings_status_valid CHECK (
    status IN ('pending', 'published', 'expired', 'revoked')
  ),
  CONSTRAINT guest_property_listings_transaction_valid CHECK (
    transaction_type IN ('sale', 'rent')
  ),
  CONSTRAINT guest_property_listings_title_present CHECK (length(btrim(title)) > 0),
  CONSTRAINT guest_property_listings_contact_name_present CHECK (length(btrim(contact_name)) > 0),
  CONSTRAINT guest_property_listings_contact_email_present CHECK (length(btrim(contact_email)) > 0),
  CONSTRAINT guest_property_listings_price_non_negative CHECK (price IS NULL OR price >= 0)
);

CREATE INDEX IF NOT EXISTS guest_property_listings_email_idx
  ON guest_property_listings (lower(contact_email));

CREATE INDEX IF NOT EXISTS guest_property_listings_status_idx
  ON guest_property_listings (status);

CREATE UNIQUE INDEX IF NOT EXISTS guest_property_listings_confirm_token_idx
  ON guest_property_listings (confirm_token_hash)
  WHERE confirm_token_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS guest_property_listings_manage_token_idx
  ON guest_property_listings (manage_token_hash)
  WHERE manage_token_hash IS NOT NULL;

DROP TRIGGER IF EXISTS guest_property_listings_set_updated_at ON guest_property_listings;
CREATE TRIGGER guest_property_listings_set_updated_at
  BEFORE UPDATE ON guest_property_listings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

GRANT SELECT, INSERT, UPDATE, DELETE ON guest_property_listings TO nexa_app;

CREATE TABLE IF NOT EXISTS guest_property_listing_attempts (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash     text        NOT NULL,
  email_hash  text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS guest_property_listing_attempts_rate_idx
  ON guest_property_listing_attempts (ip_hash, email_hash, created_at DESC);

GRANT SELECT, INSERT ON guest_property_listing_attempts TO nexa_app;
