"use client";

import { useActionState } from "react";

import { saveMarketplaceSearchAction } from "@/app/(marketplace)/actions";
import { initialSavedSearchActionState } from "@/app/(marketplace)/action-state";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Label } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
} from "@/lib/crm/domain";
import type { SavedSearchCriteria } from "@/lib/marketplace/saved-search-criteria";
import { TRANSACTION_TYPES, TRANSACTION_LABELS } from "@/lib/properties/domain";

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm";

export function SaveMarketplaceSearchForm({
  prefill,
  variant = "default",
}: {
  prefill: Partial<SavedSearchCriteria>;
  variant?: "default" | "marketplace";
}) {
  const [state, action, pending] = useActionState(
    saveMarketplaceSearchAction,
    initialSavedSearchActionState,
  );

  const locationsDefault = (prefill.preferredLocations ?? []).join(", ");

  if (state.status === "success") {
    return <Alert tone="success">{state.message}</Alert>;
  }

  const shellClass =
    variant === "marketplace"
      ? "space-y-5"
      : "space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4";

  return (
    <form action={action} className={shellClass}>
      {variant === "default" ? (
        <div>
          <p className="text-[13px] font-semibold text-foreground">Save this search &amp; get notified</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Email only — no account. Confirm via link before alerts start (expires in 7 days).
          </p>
        </div>
      ) : null}

      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {prefill.drawArea ? (
        <input type="hidden" name="drawArea" value={prefill.drawArea} />
      ) : null}
      {prefill.centerLat != null ? (
        <input type="hidden" name="centerLat" value={String(prefill.centerLat)} />
      ) : null}
      {prefill.centerLng != null ? (
        <input type="hidden" name="centerLng" value={String(prefill.centerLng)} />
      ) : null}
      {prefill.radiusKm != null ? (
        <input type="hidden" name="radiusKm" value={String(prefill.radiusKm)} />
      ) : null}

      {state.status === "error" && state.message ? (
        <Alert tone="danger">{state.message}</Alert>
      ) : null}

      <Field label="Email" error={state.fieldErrors?.email} required>
        {({ id, describedBy }) => (
          <Input id={id} name="email" type="email" required aria-describedby={describedBy} autoComplete="email" />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="desiredTransactionType">Transaction</Label>
          <select
            id="desiredTransactionType"
            name="desiredTransactionType"
            className={selectClass}
            defaultValue={prefill.desiredTransactionType ?? ""}
          >
            <option value="">Any</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {TRANSACTION_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <Field label="Locations" hint="Comma-separated cities or neighborhoods" error={state.fieldErrors?.preferredLocations}>
          {({ id, describedBy }) => (
            <Input
              id={id}
              name="preferredLocations"
              defaultValue={locationsDefault}
              aria-describedby={describedBy}
              placeholder="Lisbon, Cascais"
            />
          )}
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Budget min (EUR)" error={state.fieldErrors?.budgetMin}>
          {({ id, describedBy }) => (
            <Input id={id} name="budgetMin" type="number" min={0} defaultValue={prefill.budgetMin ?? ""} aria-describedby={describedBy} />
          )}
        </Field>
        <Field label="Budget max (EUR)" error={state.fieldErrors?.budgetMax}>
          {({ id, describedBy }) => (
            <Input id={id} name="budgetMax" type="number" min={0} defaultValue={prefill.budgetMax ?? ""} aria-describedby={describedBy} />
          )}
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bedrooms min" error={state.fieldErrors?.bedroomsMin}>
          {({ id, describedBy }) => (
            <Input id={id} name="bedroomsMin" type="number" min={0} defaultValue={prefill.bedroomsMin ?? ""} aria-describedby={describedBy} />
          )}
        </Field>
        <Field label="Bedrooms max" error={state.fieldErrors?.bedroomsMax}>
          {({ id, describedBy }) => (
            <Input id={id} name="bedroomsMax" type="number" min={0} defaultValue={prefill.bedroomsMax ?? ""} aria-describedby={describedBy} />
          )}
        </Field>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-[13px] font-medium">Property types</legend>
        <div className="flex flex-wrap gap-3">
          {PROPERTY_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                name="propertyTypes[]"
                value={type}
                defaultChecked={prefill.propertyTypes?.includes(type)}
              />
              {PROPERTY_TYPE_LABELS[type]}
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Other preferences" error={state.fieldErrors?.requirements}>
        {({ id, describedBy }) => (
          <Textarea
            id={id}
            name="requirements"
            rows={3}
            defaultValue={prefill.requirements ?? ""}
            aria-describedby={describedBy}
            placeholder="Parking, furnished, balcony…"
          />
        )}
      </Field>

      <Button
        type="submit"
        loading={pending}
        className={
          variant === "marketplace"
            ? "w-full rounded-full bg-brand text-brand-foreground hover:bg-brand-hover sm:w-auto"
            : undefined
        }
      >
        Save search
      </Button>
    </form>
  );
}
