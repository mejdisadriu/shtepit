"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { initialSettingsActionState } from "./action-state";
import { renameOrganization } from "./actions";

export function RenameOrganizationForm({
  orgSlug,
  currentName,
}: {
  orgSlug: string;
  currentName: string;
}) {
  const [state, action, pending] = useActionState(
    renameOrganization,
    initialSettingsActionState,
  );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orgSlug" value={orgSlug} />

      {state.status === "error" && state.message ? (
        <Alert tone="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" && state.message ? (
        <Alert tone="success">{state.message}</Alert>
      ) : null}

      <Field
        label="Organization name"
        hint="Shown throughout the application and on invitations."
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
          />
        )}
      </Field>

      <Button type="submit" loading={pending} size="sm">
        Save changes
      </Button>
    </form>
  );
}
