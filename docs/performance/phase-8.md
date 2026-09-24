# Phase 8 — Team performance reporting

Aggregates existing **properties**, **clients**, and **deals** data. No duplicate tracking tables.

## Metrics (per user)

| Metric | Source |
|--------|--------|
| Properties registered | `properties.created_by_id`, `created_at` in period; breakdown by current `status` |
| Clients added | `clients.created_by_id`, `created_at` in period |
| Clients currently assigned | `clients.assigned_agent_id` (snapshot, not period-filtered) |
| Deals closed | `deals.status = closed`, `assigned_agent_id`, `actual_close_date` in period |
| Commission | Sum of `commission_amount` on those closed deals |

## Permissions

- `performance:read_own` — agent, manager, admin, owner → `/[orgSlug]/performance`
- `performance:read_team` — manager, admin, owner → `/[orgSlug]/performance/team` and member drill-down
- Assistant / viewer — no performance routes

## UI

- **My performance** — period toolbar (week / month / quarter / all / custom)
- **Team performance** — sortable table of **all members** (zeros included)
- **Members** — “View stats” links for managers; agents see own link only
- **Attribution** — client, property, and deal detail show **Created by** and **Assigned / listing agent**

## Verification

```bash
pnpm test                      # performance-phase-8.test.ts
pnpm verify:performance-workflow
```

## Limitations

- Reporting only — no payouts, gamification, or export
- Mixed currencies summed without FX
- Assignment counts are current-state, not historical reassignment
