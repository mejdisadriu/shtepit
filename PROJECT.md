# Shtëpit.com / NEXA — Project overview

**Product:** Premium real estate marketplace (Shtëpit.com) plus multi-tenant agency CRM (NEXA) on one stack.

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, PostgreSQL (Neon), Drizzle mirror of SQL migrations, Better Auth, Vitest + PGlite.

## Architecture

- **Public marketplace** — `(marketplace)/` routes at site root: browse, listing detail, agencies, favorites, guest publish, saved-search alerts.
- **Consumer account** — `(consumer-account)/account/*` for private sellers (guest-listings org, RLS-scoped).
- **Agency app** — `(app)/[orgSlug]/*` CRM: properties, clients, deals, matching, performance, marketplace settings.

Tenant isolation: RLS on org-scoped tables; marketplace public read via `withMarketplacePublicRead()`.

## Key docs

- `FEATURE_GAP_ANALYSIS.md` — vs Immobiliare-style target
- `DEVELOPMENT_PROGRESS.md` — phased delivery log
- `docs/marketplace/*.md` — marketplace phases
- `docs/adr/` — architecture decisions

## Environment

See `.env.example` and `README.md` (`DATABASE_URL`, `AUTH_SECRET`, `APP_URL`, optional SMTP/storage).

## Current focus

Closing marketplace gaps: publication wizard, account dashboard, authenticated saved searches, then agency/admin/monetization modules.