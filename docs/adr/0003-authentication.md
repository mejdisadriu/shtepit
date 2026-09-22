# 3. Authentication and organization membership

Status: accepted (Phase 1)

## Context

NEXA needs email/password authentication with real verification, password
reset, sessions, organizations, roles, and invitations. The candidates were a
hosted identity provider (Clerk, WorkOS), a self-hosted library (Better Auth,
Auth.js), or a hand-rolled implementation.

The owner asked for a recommendation rather than choosing.

## Decision

Better Auth, self-hosted against the project's own PostgreSQL database, using
its organization plugin for organizations, roles, and invitations.

Sessions are database-backed and carried in `httpOnly`, `secure`, `sameSite`
cookies. No tokens in `localStorage`.

Roles: `owner`, `admin`, `manager`, `agent`, `assistant`, `viewer`.

Two access-control layers exist, deliberately. `lib/auth/access.ts` configures
what the plugin's own endpoints permit; `lib/authz/permissions.ts` is the
authority for everything the application itself builds, and is the one covered
by tests. Both are driven by the same six roles, so they cannot disagree about
who exists — only about what they each protect.

Rejected alternatives:

- **Clerk** is faster to integrate and better-looking out of the box, but
  prices per monthly active user, puts the user table outside our database, and
  makes joining users to tenant data a cross-system concern. For a product whose
  central guarantee is database-enforced tenant isolation, the identity data
  should live in the same database as the tenant data.
- **Hand-rolling** was rejected on security grounds despite the reasonable
  prior implementation in an unrelated project on this machine. Session
  rotation, timing-safe comparison, reset-token lifecycle, and enumeration
  resistance are all easy to get subtly wrong.

## Consequences

More configuration than a hosted provider, and email deliverability is our
problem. Users, organizations, and memberships are ordinary tables we can join
against and protect with the same row-level security policies as everything
else.

## Revisit when

Enterprise customers require SAML or SCIM. Better Auth supports SSO, but WorkOS
may be a better fit at that point.
