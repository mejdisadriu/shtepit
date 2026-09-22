# 2. Tenant isolation in the database

Status: accepted (Phase 1)

## Context

Every NEXA feature — leads, clients, properties, conversations, documents,
analytics, AI memory — belongs to an agency. Agencies are competitors. A single
forgotten `where organization_id = ?` would expose one agency's pipeline to
another, which is the most severe failure this product can have.

Application-level scoping alone relies on every developer and every future AI
tool call remembering to scope every query. That assumption fails eventually.

Retrofitting isolation after feature tables exist requires auditing every query
in the codebase. It has to be decided now.

## Decision

Isolation is enforced twice, independently.

1. **In PostgreSQL.** Every tenant-owned table carries a non-null
   `organization_id`. Row-level security is enabled on each, with policies
   filtering against a per-transaction setting, `app.current_organization_id`.
2. **In the application.** All database access goes through a single
   `withOrgContext(orgId, fn)` wrapper that sets that setting, and a
   `requireOrg(role)` server-side guard resolves and authorizes the tenant
   before any handler runs.

The application never connects as a superuser or table owner in request
handlers, because row-level security does not apply to them. Migrations use a
separate privileged connection.

A test asserting that organization A cannot read organization B's rows is part
of the Phase 1 definition of done and must never be skipped.

## Consequences

Slightly more ceremony per query, and migrations must remember to enable
policies on new tables — enforced by a lint check over the schema.

In exchange, an unscoped query returns zero rows instead of another tenant's
data. The safe outcome becomes the default rather than the disciplined one.
