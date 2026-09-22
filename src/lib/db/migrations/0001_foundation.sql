-- Phase 1 foundation: identity, organizations, membership, audit.
--
-- Two-tier access model (see docs/adr/0002-tenant-isolation.md):
--
--   * The migration/runtime owner role is used by the identity layer. It owns
--     these tables and therefore bypasses row-level security, which it needs in
--     order to answer cross-organization questions such as "which organizations
--     does this user belong to?".
--
--   * The `nexa_app` role is used for all tenant data access. It owns nothing,
--     has no BYPASSRLS, and is subject to every policy below. Application code
--     reaches it through withOrgContext(), which does SET LOCAL ROLE and sets
--     app.current_organization_id for the transaction.
--
-- Note the deliberate absence of grants on sessions, accounts, and
-- verifications: the tenant-scoped role has no access to credential material
-- at all.

-- ---------------------------------------------------------------------------
-- Tenant-scoped application role
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'nexa_app') THEN
    CREATE ROLE nexa_app NOLOGIN;
  END IF;
END
$$;

-- Allow the connecting role to assume nexa_app. Superusers are implicitly
-- members of every role, so this may be a no-op.
DO $$
BEGIN
  EXECUTE format('GRANT nexa_app TO %I', current_user);
EXCEPTION
  WHEN OTHERS THEN NULL;
END
$$;

-- ---------------------------------------------------------------------------
-- Tenant context
-- ---------------------------------------------------------------------------

-- Returns the organization scope for the current transaction, or NULL when
-- none is set. Every policy compares against this, so an unset context yields
-- NULL, every comparison is NULL, and no rows are visible. The safe outcome is
-- the default rather than the disciplined one.
CREATE OR REPLACE FUNCTION app_current_organization_id() RETURNS text
  LANGUAGE sql
  STABLE
AS $$
  SELECT nullif(current_setting('app.current_organization_id', true), '')
$$;

-- ---------------------------------------------------------------------------
-- Identity
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id             text PRIMARY KEY,
  name           text        NOT NULL,
  email          text        NOT NULL UNIQUE,
  email_verified boolean     NOT NULL DEFAULT false,
  image          text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS organizations (
  id         text PRIMARY KEY,
  name       text        NOT NULL,
  slug       text        NOT NULL UNIQUE,
  logo       text,
  metadata   text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id                      text PRIMARY KEY,
  token                   text        NOT NULL UNIQUE,
  user_id                 text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  active_organization_id  text        REFERENCES organizations (id) ON DELETE SET NULL,
  expires_at              timestamptz NOT NULL,
  ip_address              text,
  user_agent              text,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);

CREATE TABLE IF NOT EXISTS accounts (
  id                        text PRIMARY KEY,
  account_id                text        NOT NULL,
  provider_id               text        NOT NULL,
  user_id                   text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  access_token              text,
  refresh_token             text,
  id_token                  text,
  access_token_expires_at   timestamptz,
  refresh_token_expires_at  timestamptz,
  scope                     text,
  password                  text,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accounts_user_id_idx ON accounts (user_id);

CREATE TABLE IF NOT EXISTS verifications (
  id         text PRIMARY KEY,
  identifier text        NOT NULL,
  value      text        NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS verifications_identifier_idx ON verifications (identifier);

-- ---------------------------------------------------------------------------
-- Membership
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS memberships (
  id              text PRIMARY KEY,
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  user_id         text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  role            text        NOT NULL DEFAULT 'agent',
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT memberships_unique_user_per_org UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS memberships_organization_id_idx ON memberships (organization_id);
CREATE INDEX IF NOT EXISTS memberships_user_id_idx ON memberships (user_id);

CREATE TABLE IF NOT EXISTS invitations (
  id              text PRIMARY KEY,
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  email           text        NOT NULL,
  role            text,
  status          text        NOT NULL DEFAULT 'pending',
  inviter_id      text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at      timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invitations_organization_id_idx ON invitations (organization_id);
CREATE INDEX IF NOT EXISTS invitations_email_idx ON invitations (email);

-- ---------------------------------------------------------------------------
-- Audit
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS audit_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  actor_user_id   text        REFERENCES users (id) ON DELETE SET NULL,
  action          text        NOT NULL,
  resource_type   text        NOT NULL,
  resource_id     text,
  metadata        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  ip_address      text,
  user_agent      text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_logs_org_created_idx
  ON audit_logs (organization_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships   ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE users         ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS organizations_tenant_isolation ON organizations;
CREATE POLICY organizations_tenant_isolation ON organizations
  USING (id = app_current_organization_id())
  WITH CHECK (id = app_current_organization_id());

DROP POLICY IF EXISTS memberships_tenant_isolation ON memberships;
CREATE POLICY memberships_tenant_isolation ON memberships
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS invitations_tenant_isolation ON invitations;
CREATE POLICY invitations_tenant_isolation ON invitations
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

DROP POLICY IF EXISTS audit_logs_tenant_isolation ON audit_logs;
CREATE POLICY audit_logs_tenant_isolation ON audit_logs
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

-- Users are globally unique but only visible through a shared membership, so
-- the tenant-scoped role can render a member list without being able to
-- enumerate the entire user base.
DROP POLICY IF EXISTS users_visible_within_organization ON users;
CREATE POLICY users_visible_within_organization ON users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM memberships m
      WHERE m.user_id = users.id
        AND m.organization_id = app_current_organization_id()
    )
  );

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO nexa_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON organizations TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON memberships   TO nexa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON invitations   TO nexa_app;
GRANT SELECT, INSERT                 ON audit_logs    TO nexa_app;
GRANT SELECT                         ON users         TO nexa_app;
