"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { initialSettingsActionState } from "./action-state";
import { renameOrganization } from "./actions";

export function RenameOrganizationForm({
  orgSlug,
  currentName,
  renameLocked = false,
  lockMessage,
}: {
  orgSlug: string;
  currentName: string;
  renameLocked?: boolean;
  lockMessage?: string;
}) {
  const { locale, app: t } = useAppLocale();
  const [state, action, pending] = useActionState(
    renameOrganization,
    initialSettingsActionState,
  );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orgSlug" value={orgSlug} />
      <input type="hidden" name="locale" value={locale} />

      {state.status === "error" && state.message ? (
        <Alert tone="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" && state.message ? (
        <Alert tone="success">{state.message}</Alert>
      ) : null}
      {renameLocked && lockMessage ? (
        <Alert tone="info">{lockMessage}</Alert>
      ) : null}

      <Field
        label={t.settings.orgName}
        hint={t.settings.orgNameHint}
        error={state.fieldErrors?.name}
        required
      >
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="name"
            defaultValue={currentName}
            aria-describedby={describedBy}
            aria-invalid={Boolean(state.fieldErrors?.name)}
            maxLength={80}
            required
            readOnly={renameLocked}
            disabled={renameLocked}
          />
        )}
      </Field>

      {!renameLocked ? (
        <Button type="submit" loading={pending} size="sm">
          {t.settings.orgNameSave}
        </Button>
      ) : null}
    </form>
  );
}
