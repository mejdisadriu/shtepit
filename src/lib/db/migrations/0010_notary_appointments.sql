-- Phase 10: Notary appointments tied to deals.

CREATE TABLE IF NOT EXISTS notary_appointments (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   text        NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  deal_id           uuid        NOT NULL,
  notary_name       text        NOT NULL,
  notary_address    text        NOT NULL,
  appointment_at    timestamptz NOT NULL,
  status            text        NOT NULL DEFAULT 'scheduled',
  notes             text,
  reminder_sent_at  timestamptz,
  created_by_id     text        REFERENCES users (id) ON DELETE SET NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT notary_appointments_status_valid CHECK (
    status IN ('scheduled', 'confirmed', 'completed', 'cancelled', 'rescheduled')
  ),
  CONSTRAINT notary_appointments_deal_unique UNIQUE (organization_id, deal_id),
  CONSTRAINT notary_appointments_deal_same_org FOREIGN KEY (organization_id, deal_id)
    REFERENCES deals (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS notary_appointments_org_appointment_idx
  ON notary_appointments (organization_id, appointment_at);

CREATE INDEX IF NOT EXISTS notary_appointments_reminder_idx
  ON notary_appointments (organization_id, status, appointment_at)
  WHERE reminder_sent_at IS NULL;

ALTER TABLE notary_appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notary_appointments_tenant_isolation ON notary_appointments;
CREATE POLICY notary_appointments_tenant_isolation ON notary_appointments
  USING (organization_id = app_current_organization_id())
  WITH CHECK (organization_id = app_current_organization_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON notary_appointments TO nexa_app;

ALTER TABLE deal_activities DROP CONSTRAINT IF EXISTS deal_activities_type_valid;
ALTER TABLE deal_activities
  ADD CONSTRAINT deal_activities_type_valid CHECK (
    type IN (
      'deal_created', 'status_changed', 'details_updated', 'document_added', 'document_removed',
      'notary_scheduled', 'notary_confirmed', 'notary_completed', 'notary_cancelled', 'notary_rescheduled'
    )
  );
