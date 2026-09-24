# Phase 9 — WhatsApp notifications (Twilio)

Outbound WhatsApp alerts for agents who opt in. In-app notifications remain the primary inbox; WhatsApp is additive.

## Architecture

- `WhatsAppProvider` in `src/lib/whatsapp/types.ts` — swappable provider (Twilio first).
- `sendWhatsAppMessage()` in `src/lib/whatsapp/send.ts` — mirrors `sendMail()` (production throws when unconfigured; development logs + `.data/dev-whatsapp-outbox.jsonl`).
- `maybeNotifyAgentWhatsApp()` in `src/lib/whatsapp/dispatch.ts` — enforces phone, consent timestamp, and per-event preference before sending.

## User settings

Global on `users`:

- `whatsapp_phone`
- `whatsapp_consent_at` (required for any send)
- `notification_preferences` JSON: `marketplace_inquiry`, `deal_status_change`, `task_reminder` (default **false**)

UI: `/[orgSlug]/settings/notifications`

## Triggers

| Event | In-app | WhatsApp |
|-------|--------|----------|
| Marketplace inquiry | existing | opt-in listing agent |
| Deal status change | **new** | opt-in assigned agent |
| Task due reminder | **new** (manual runner) | opt-in assignee |
| CRM client match (≥70%, hardPass) | **new** (assigned agent in-app) | client if consent on **client record**; agent always (consent only, no pref toggle) |

When a listing becomes publicly eligible, `maybeNotifySavedSearchAlertsOnEligibilityChange` also runs CRM match alerts using rows in `property_client_matches`.

**Client record fields:** `clients.whatsapp_phone`, `clients.whatsapp_consent_at` — set on create/edit client forms.

Task reminders: `POST /api/dev/task-reminders` (development only) or call `processDueTaskReminders()` from a script.

## Twilio production setup

1. Create a [Twilio](https://www.twilio.com/) account.
2. Enable **WhatsApp** in the console; join the **sandbox** for development (`whatsapp:+14155238886` sender).
3. From your phone, send the sandbox join code to the sandbox number (shown in Twilio console).
4. Set environment variables:
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_WHATSAPP_FROM=whatsapp:+14155238886` (sandbox) or your approved business sender
5. Agent opts in under **Settings → Notifications** with their WhatsApp number in E.164 format.
6. Restart the app so env vars load.

For production outside the sandbox, complete Twilio/Meta WhatsApp Business verification and use an approved sender; message templates may be required for proactive notifications.

## Verification

```bash
pnpm db:migrate
pnpm verify:whatsapp-workflow
pnpm verify:crm-match-whatsapp-workflow
```

Check `.data/dev-whatsapp-outbox.jsonl` when Twilio is not configured.

## Not in this phase

- Two-way WhatsApp in CRM
- Client → agency WhatsApp intake
- Saved-search visitor WhatsApp
- Marketing bulk sends
- Scheduled cron (use dev runner until a worker phase)
