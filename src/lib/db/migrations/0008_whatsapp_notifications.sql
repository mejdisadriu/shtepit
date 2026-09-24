-- Phase 9: WhatsApp notification preferences and task reminder tracking.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS whatsapp_phone text,
  ADD COLUMN IF NOT EXISTS whatsapp_consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS notification_preferences jsonb NOT NULL DEFAULT '{
    "marketplace_inquiry": false,
    "deal_status_change": false,
    "task_reminder": false
  }'::jsonb;

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS reminder_sent_at timestamptz;
