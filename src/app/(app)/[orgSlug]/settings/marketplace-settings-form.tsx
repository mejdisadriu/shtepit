"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { MarketplaceSettings } from "@/lib/marketplace/settings";

import { initialActionState, saveMarketplaceSettings } from "./actions";

export function MarketplaceSettingsForm({
  orgSlug,
  settings,
  mayUpdate,
}: {
  orgSlug: string;
  settings: MarketplaceSettings;
  mayUpdate: boolean;
}) {
  const [state, action, pending] = useActionState(saveMarketplaceSettings, initialActionState);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orgSlug" value={orgSlug} />
      <input type="hidden" name="enabled" value="off" />
      <input type="hidden" name="showAgencyName" value="off" />
      <input type="hidden" name="showLogo" value="off" />

      {state.status === "error" && state.message ? (
        <Alert tone="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" && state.message ? (
        <Alert tone="success">{state.message}</Alert>
      ) : null}

      <label className="flex items-start gap-3 text-[13px]">
        <input
          type="checkbox"
          name="enabled"
          value="on"
          defaultChecked={settings.enabled}
          disabled={!mayUpdate}
          className="mt-0.5"
        />
        <span>
          <span className="font-medium text-foreground">Publish on public marketplace</span>
          <span className="mt-0.5 block text-muted-foreground">
            When enabled, active listings marked visible appear at{" "}
            <span className="font-mono text-[12px]">/marketplace</span>. Existing organizations
            stay opted out until you turn this on.
          </span>
        </span>
      </label>

      <Field
        label="Public contact email"
        hint="Shown on listing detail pages."
        error={state.fieldErrors?.publicContactEmail}
      >
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="publicContactEmail"
            type="email"
            defaultValue={settings.publicContactEmail ?? ""}
            disabled={!mayUpdate}
            aria-describedby={describedBy}
          />
        )}
      </Field>

      <Field label="Public contact phone" error={state.fieldErrors?.publicContactPhone}>
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="publicContactPhone"
            defaultValue={settings.publicContactPhone ?? ""}
            disabled={!mayUpdate}
            aria-describedby={describedBy}
          />
        )}
      </Field>

      <div className="flex flex-wrap gap-4 text-[13px]">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="showAgencyName"
            value="on"
            defaultChecked={settings.showAgencyName}
            disabled={!mayUpdate}
          />
          Show agency name
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="showLogo"
            value="on"
            defaultChecked={settings.showLogo}
            disabled={!mayUpdate}
          />
          Show logo when available
        </label>
      </div>

      {mayUpdate ? (
        <Button type="submit" size="sm" loading={pending}>
          Save marketplace settings
        </Button>
      ) : null}
    </form>
  );
}
