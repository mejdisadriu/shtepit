-- Guest / private seller listings: optional contact for later account claim.

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS guest_contact_email text,
  ADD COLUMN IF NOT EXISTS guest_contact_phone text,
  ADD COLUMN IF NOT EXISTS guest_claimed_at timestamptz;

CREATE INDEX IF NOT EXISTS properties_guest_email_unclaimed_idx
  ON properties (lower(guest_contact_email))
  WHERE guest_contact_email IS NOT NULL AND created_by_id IS NULL;

CREATE TABLE IF NOT EXISTS guest_listing_attempts (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash    text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS guest_listing_attempts_ip_created_idx
  ON guest_listing_attempts (ip_hash, created_at DESC);

ALTER TABLE guest_listing_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS guest_listing_attempts_deny ON guest_listing_attempts;
CREATE POLICY guest_listing_attempts_deny ON guest_listing_attempts
  FOR ALL
  USING (false);

GRANT SELECT, INSERT ON guest_listing_attempts TO nexa_app;
