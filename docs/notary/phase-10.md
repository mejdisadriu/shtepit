# Phase 10 — Notary appointments

Internal scheduling and notifications tied to deals. No integration with notary office systems.

## When scheduling is available

Only when the deal status is **`under_contract`**. One appointment row per deal (updated in place on reschedule).

## Status flow

`scheduled` → `confirmed` → `completed` | `cancelled` | `rescheduled`

- **Scheduled / rescheduled / cancelled / reminder:** WhatsApp (if consent + number) and/or email; in-app for assigned agent.
- **Confirmed:** deal activity + in-app notification to agent only.
- **Completed:** deal activity only (does not change deal status).

## Reminders

Default **24 hours** before `appointment_at` (`NOTARY_REMINDER_HOURS_BEFORE` in env).

Development runner:

```bash
pnpm notary-reminders:run
# or POST /api/dev/notary-reminders
```

## Verification

```bash
pnpm db:migrate
pnpm verify:notary-workflow
```

Requires an **`under_contract`** deal on the target org (e.g. `kosova-estate`).

## Out of scope

Calendar sync, e-sign, government/notary APIs, automatic deal status changes from appointment completion.
