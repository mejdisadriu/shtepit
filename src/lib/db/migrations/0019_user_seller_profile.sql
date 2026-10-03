-- Private seller profile: phone verification + name change cooldown.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS name_changed_at timestamptz;

COMMENT ON COLUMN users.whatsapp_phone IS 'Seller contact phone (E.164); verified when phone_verified is true.';
