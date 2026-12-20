-- Link marketplace saved searches to authenticated users (optional; guest email flow unchanged).

ALTER TABLE marketplace_saved_searches
  ADD COLUMN IF NOT EXISTS user_id text REFERENCES users (id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS marketplace_saved_searches_user_id_idx
  ON marketplace_saved_searches (user_id)
  WHERE user_id IS NOT NULL;

COMMENT ON COLUMN marketplace_saved_searches.user_id IS
  'When set, search is owned by a signed-in user and may skip guest email confirmation.';