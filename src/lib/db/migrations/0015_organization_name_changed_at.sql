-- Agency display name may change at most once every 30 days.

ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS name_changed_at timestamptz;

COMMENT ON COLUMN organizations.name_changed_at IS
  'When the display name was last changed; enforces a 30-day cooldown in application code.';
