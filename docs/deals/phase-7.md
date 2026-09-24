# Phase 7 — Deals

## Scope

Deals close the sales/rental loop: a transaction record linking client, property, agent, commission, and documents.

## Data model

- `deals` — status pipeline, economics, agents, cancellation reason
- `deal_documents` — storage-backed files (same pattern as property documents)
- `deal_activities` — deal timeline

**Constraint:** at most one `closed` deal per `(organization_id, property_id)`.

## Status behavior

| Status | Who can set |
|--------|-------------|
| draft → negotiating → under_contract | Agent (own deal) or manager+ |
| closed | manager+ (`deal:close`) — sets property sold/rented, client Won, logs client + property activities |
| cancelled | manager+ — requires reason; no auto-revert of client/property |

## Permissions

| Permission | Roles |
|------------|--------|
| `deal:read` | all |
| `deal:create` | agent+ |
| `deal:update_own` | agent (+ manager+ via matrix) |
| `deal:update` | manager+ |
| `deal:close` | manager+ |
| `deal:delete` | admin+ |

## UI

- `/[orgSlug]/deals` — list, filters, search
- `/[orgSlug]/deals/new?clientId=&propertyId=` — create
- `/[orgSlug]/deals/[dealId]` — detail, commission summary, documents, status actions
- Client profile — **Create deal** (emphasized for Won / Offer / Viewing)
- Overview — deals closed this month, commission sum (no FX)

## AI (6b extension)

- `get_deal`, `search_deals` (`deal:read`, requires `ai:use` for tool execution)
- `generate_business_summary` includes monthly closed count + commission total

No `create_deal` / `update_deal` AI tools in this phase.

## Verification

```bash
pnpm test                      # includes deals-phase-7.test.ts
pnpm verify:deals-workflow     # live DB: create → close + AI tools
pnpm db:migrate                # applies 0007_deals.sql
```

## Limitations

- One closed deal per property (no listing-cycle reset)
- Cancelled deals do not revert client stage or property status
- Co-agent / referral fields are display-only
- Commission dashboard sums amounts without currency conversion
- No payouts, e-sign, or invoicing
