# Phase 38 — Platform administration & monetization

## Scope

- Secure `/admin` console for Shtëpit operators (`platform_staff` + `PLATFORM_ADMIN_EMAILS` bootstrap).
- Listing moderation workflow (`pending_review` → `approved` / `rejected` / `suspended`) with audit trail.
- User and agency administration (suspend, verify, approve agencies).
- Public listing reports API + moderator queue.
- Promotion packages, Stripe Checkout (when configured), webhook fulfillment only after verified payment.
- Payments admin (promotion orders).

## Database

Migration: `src/lib/db/migrations/0021_platform_admin.sql` (after `0020_marketplace_expansion.sql` on `main`)

**Deploy:** After shipping Phase 38 (or `0020`/`0021` migrations) to production, run `pnpm db:migrate` with the production `DATABASE_URL` (direct connection, not pooler). Until these migrations apply, the homepage and listing pages return 500 because Drizzle selects columns that do not exist yet. When `DB_DIAGNOSTIC_SECRET` is set, `GET /api/internal/db-diagnostic` includes `schemaReadiness.marketplaceReady` and `pendingMigrations`.

Key tables: `platform_staff`, `property_moderation_events`, `platform_listing_reports`, `platform_audit_events`, `promotion_packages`, `promotion_orders`, `property_promotions`.

Marketplace public RLS now requires `listing_moderation_status = 'approved'` and `organizations.agency_status = 'active'`.

## Environment

- `PLATFORM_ADMIN_EMAILS` — comma-separated bootstrap super-admins.
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — required for live promotion checkout; without them the promote UI explains that billing is not configured.

## Routes

| Path | Purpose |
|------|---------|
| `/admin` | Dashboard metrics & charts |
| `/admin/listings` | Moderation queue |
| `/admin/users` | User admin |
| `/admin/agencies` | Agency admin |
| `/admin/reports` | Listing reports |
| `/admin/payments` | Promotion orders |
| `/admin/packages` | Package configuration |
| `/[orgSlug]/properties/[id]/promote` | Agency promotion purchase |
| `POST /api/marketplace/report-listing` | Public report |
| `POST /api/webhooks/stripe` | Payment fulfillment |

## Publication flow

New or re-activated `active` listings set `listing_moderation_status = pending_review` until a moderator approves. Existing live listings were backfilled to `approved` in the migration.