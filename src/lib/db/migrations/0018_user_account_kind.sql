-- Distinguish private seller vs agency signup for post-login routing.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS account_kind text;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_account_kind_check;
ALTER TABLE users
  ADD CONSTRAINT users_account_kind_check
  CHECK (account_kind IS NULL OR account_kind IN ('private', 'agency'));
