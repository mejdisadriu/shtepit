"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { WHATSAPP_EVENT_LABELS } from "@/lib/notifications/whatsapp-labels";
import type { UserNotificationSettings } from "@/lib/notifications/user-settings";

import { initialSettingsActionState } from "../action-state";
import { saveNotificationSettings } from "../actions";

const EVENT_FIELDS = [
  { name: "marketplaceInquiry", key: "marketplace_inquiry" as const },
  { name: "dealStatusChange", key: "deal_status_change" as const },
  { name: "taskReminder", key: "task_reminder" as const },
];

export function NotificationSettingsForm({
  orgSlug,
  settings,
  canEdit,
  whatsappConfigured,
  whatsappMissing,
}: {
  orgSlug: string;
  settings: UserNotificationSettings;
  canEdit: boolean;
  whatsappConfigured: boolean;
  whatsappMissing: string[];
}) {
  const [state, action, pending] = useActionState(
    saveNotificationSettings,
    initialSettingsActionState,
  );

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="orgSlug" value={orgSlug} />

      {state.status === "error" && state.message ? (
        <Alert tone="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" && state.message ? (
        <Alert tone="success">{state.message}</Alert>
      ) : null}

      {!whatsappConfigured ? (
        <Alert tone="info">
          Twilio WhatsApp is not configured ({whatsappMissing.join(", ")}). In development,
          opted-in messages are written to{" "}
          <span className="font-mono text-[12px]">.data/dev-whatsapp-outbox.jsonl</span> instead
          of being sent.
        </Alert>
      ) : null}

      <Field
        label="Your WhatsApp number"
        hint="International format with country code, e.g. +38344123456. Used across all organizations you belong to."
        error={state.fieldErrors?.whatsappPhone}
      >
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="whatsappPhone"
            defaultValue={settings.whatsappPhone ?? ""}
            disabled={!canEdit}
            placeholder="+38344123456"
            aria-describedby={describedBy}
          />
        )}
      </Field>

      <label className="flex items-start gap-3 text-[13px]">
        <input
          type="checkbox"
          name="whatsappConsent"
          value="on"
          defaultChecked={Boolean(settings.whatsappConsentAt)}
          disabled={!canEdit}
          className="mt-0.5"
        />
        <span>
          <span className="font-medium text-foreground">I agree to receive WhatsApp messages from Shtëpit</span>
          <span className="mt-0.5 block text-muted-foreground">
            Required before any WhatsApp alert is sent. You can turn off individual event types below.
          </span>
        </span>
      </label>
      {state.fieldErrors?.whatsappConsent ? (
        <p className="text-[12px] text-destructive">{state.fieldErrors.whatsappConsent}</p>
      ) : null}

      <fieldset className="space-y-3 border-t border-border pt-4">
        <legend className="text-[13px] font-semibold text-foreground">WhatsApp alerts</legend>
        <p className="text-[12px] text-muted-foreground">
          All off by default until you add a number and consent above. In-app notifications are
          unchanged.
        </p>
        {EVENT_FIELDS.map(({ name, key }) => (
          <label key={key} className="flex items-center gap-3 text-[13px]">
            <input
              type="checkbox"
              name={name}
              value="on"
              defaultChecked={settings.preferences[key]}
              disabled={!canEdit}
            />
            {WHATSAPP_EVENT_LABELS[key]}
          </label>
        ))}
      </fieldset>

      {canEdit ? (
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save notification settings"}
        </Button>
      ) : null}
    </form>
  );
}
