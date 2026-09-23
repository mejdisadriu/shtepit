# NEXA

An AI operating system for real estate. Multi-tenant SaaS: agencies, teams,
CRM, properties, and AI tooling on one platform.

This repository is the single source of truth for NEXA.

## Status — Phase 3, Property management

Built: Phase 2 CRM foundation plus property listings (CRUD, statuses, sale/rent,
pricing, location, attributes, amenities, descriptions), object storage
abstraction with local driver, property media and documents, activity timeline,
list/search/filter/sort/pagination, and detail pages with gallery.

Not built: AI matching, market intelligence, external listing portals,
properties-to-clients linking, and deals. Placeholders on the detail page state
this plainly. See docs/adr/0005-no-fake-functionality.md.

## Install

Requires Node 22 or newer, pnpm 9 or newer, and PostgreSQL 16 or newer with
the `pgvector` extension available. Run `pnpm doctor` to check.

```bash
pnpm install
cp .env.example .env.local
```

Then fill in `.env.local` — see the next section — and apply the schema:

```bash
pnpm db:migrate
```

### Getting a database

Any PostgreSQL 16+ instance works. This project is linked to a
[Neon](https://neon.tech) project, so `neon checkout <branch>` writes
`DATABASE_URL` into `.env.local` for you and each branch is an isolated copy:

```bash
neon checkout development   # never develop against the production branch
```

`AUTH_SECRET` is not supplied by Neon. Generate one with `openssl rand -hex 32`.

## Environment variables

Every variable the application reads is listed in `.env.example`. Nothing is
read that is not declared there.

| Variable | Required | Purpose |
| --- | --- | --- |
| `APP_URL` | yes | Public origin, used in email links and auth callbacks |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `AUTH_SECRET` | yes | Session signing key, at least 32 characters |
| `AUTH_URL` | no | Defaults to `APP_URL` |
| `SMTP_HOST` | production | Transactional email host |
| `SMTP_PORT` | no | Defaults to `587` |
| `SMTP_SECURE` | no | `true` for implicit TLS, defaults to `false` |
| `SMTP_USER` | production | SMTP username |
| `SMTP_PASS` | production | SMTP password |
| `MAIL_FROM` | production | From address, e.g. `NEXA <noreply@example.com>` |
| `NEXA_DEMO_MODE` | no | Set to `true` locally to enable explicit CRM demo seeding on Leads |
| `STORAGE_DRIVER` | no | `local` (default) for property uploads; S3/R2/Supabase planned |
| `LOCAL_STORAGE_PATH` | no | Directory for local object storage (default: `.data/storage`) |

In production, a missing required variable stops the server at startup. In
development the application still boots and shows exactly what is missing, so
you can see the real state of the instance rather than a stack trace.

While SMTP is unconfigured in development, verification and reset links are
written to the server console and the interface says so. Nothing is silently
dropped.

Generate a signing secret with:

```bash
openssl rand -hex 32
```

## Run

```bash
pnpm dev        # development server on http://localhost:3000
pnpm build      # production build
pnpm start      # serve the production build
```

Visiting the application before it is configured shows a setup screen naming
the missing variables, rather than failing.

## Database migrations

Migrations are plain SQL in `src/lib/db/migrations/`, applied in filename
order and recorded in `_nexa_migrations`. They are forward-only.

```bash
pnpm db:migrate
```

Run migrations as **the same database role the application connects as**. The
tenancy model depends on that role owning the tables: it bypasses row-level
security so the identity layer can answer cross-organization questions, while
the unprivileged `nexa_app` role — which the application drops to for all
tenant data — cannot. Running migrations as a different role silently breaks
that split.

`src/lib/db/schema.ts` is the typed mirror of these migrations. A test fails
if the two disagree, so they cannot drift apart unnoticed.

To add a migration, create the next numbered `.sql` file and update
`schema.ts` to match.

## Tests

```bash
pnpm test         # once
pnpm test:watch   # on change
```

The suite runs against real PostgreSQL compiled to WebAssembly, so row-level
security, roles, and policies behave exactly as in production — a mock could
not verify what these tests exist to verify. No database server is needed to
run them.

Coverage:

- `tenant-isolation.test.ts` — proves one organization cannot read, write, or
  update another's rows, including when a query omits its filter entirely.
- `permissions.test.ts` — the role and permission matrix and its invariants.
- `schema-drift.test.ts` — migrations and the typed schema agree, every tenant
  table has row-level security, and the tenant role cannot bypass it.

### Against a real database server

```bash
pnpm db:migrate   # once, if the schema is not applied
pnpm test:live
```

`live-auth-flow.test.ts` drives sign-up, the refusal to sign in before
verification, verification through the emailed link, sign-in, session
persistence, organization creation, and tenant isolation — through
`auth.handler()`, the same entry point the route handler uses.

It creates real accounts and deletes them afterwards, so it is gated behind
`NEXA_LIVE_DB_TESTS=1`, which only `pnpm test:live` sets. `pnpm test` skips it.
Point it at a development branch or a throwaway database, never production.

## Checks

```bash
pnpm typecheck
pnpm lint
```

## Architecture

Decisions are recorded in [`docs/adr/`](docs/adr/). Read those before making
structural changes.

```
src/app/            Routes. (auth) for sign-in/up, (app)/[orgSlug] for the shell.
src/components/ui/  Design system primitives.
src/components/shell/  Sidebar, top bar, switcher, user menu, notifications.
src/lib/authz/      Roles, permission matrix, server-side guards.
src/lib/db/         Schema, migrations, tenant-scoped access.
src/lib/auth/       Authentication instance and session helpers.
src/lib/config/     Environment, integration registry, navigation model.
src/tests/          Vitest suites.
```

Three rules hold the design together:

**Tenant isolation is enforced in PostgreSQL, not only in application code.**
Every tenant table carries `organization_id` under a row-level security
policy. Application code reaches tenant data through `withOrgContext()`, which
drops to the unprivileged `nexa_app` role for the transaction. A query that
forgets its filter returns nothing instead of another agency's pipeline.

**Authorization is server-side and re-checked at every entry point.** The slug
in a URL is untrusted until `requireOrg()` resolves it to a membership row for
the signed-in user. Non-members get a 404, not a 403, so the existence of
another agency is never revealed. Server actions re-authorize rather than
trusting the page that rendered the form.

**Unimplemented means visibly unimplemented.** Integrations declare the
environment variables they need and the UI derives its state from whether
those are actually set. There are no controls that look functional and do
nothing.
