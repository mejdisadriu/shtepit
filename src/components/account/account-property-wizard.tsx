"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";

import { submitAccountPropertyWizardAction } from "@/app/(consumer-account)/account/actions";
import { initialAccountPropertyActionState } from "@/app/(consumer-account)/account/action-state";
import { AccountPropertyPhotoPicker } from "@/components/account/account-property-photo-picker";
import { KosovoCitySelect } from "@/components/geo/kosovo-city-select";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Label } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  AMENITIES,
  AMENITY_LABELS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  TRANSACTION_LABELS,
  TRANSACTION_TYPES,
} from "@/lib/properties/domain";
import {
  WIZARD_STEPS,
  validateWizardStep,
  type WizardStepId,
} from "@/lib/validation/account-property-wizard";
import type { AccountPropertyFormValues } from "@/lib/validation/account-property";
import { cn } from "@/lib/utils";

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm font-medium text-foreground";

export type AccountPropertyWizardDefaults = Partial<AccountPropertyFormValues> & {
  propertyId?: string;
};

export function AccountPropertyWizard({
  storageReady,
  defaults = {},
  initialStep = "transaction",
}: {
  storageReady: boolean;
  defaults?: AccountPropertyWizardDefaults;
  initialStep?: WizardStepId;
}) {
  const router = useRouter();
  const { t } = useMarketplaceLocale();
  const f = t.accountForm;
  const [step, setStep] = useState<WizardStepId>(initialStep);
  const [propertyId, setPropertyId] = useState(defaults.propertyId ?? "");
  const [localError, setLocalError] = useState<string | null>(null);

  const [state, action, pending] = useActionState(
    submitAccountPropertyWizardAction,
    initialAccountPropertyActionState,
  );

  const fieldValues: AccountPropertyFormValues = useMemo(() => {
    const base: AccountPropertyFormValues = {
      title: defaults.title ?? "",
      transactionType: defaults.transactionType ?? "sale",
      propertyType: defaults.propertyType ?? "",
      city: defaults.city ?? "",
      price: defaults.price ?? "",
      currency: defaults.currency ?? "EUR",
      neighborhood: defaults.neighborhood ?? "",
      addressLine1: defaults.addressLine1 ?? "",
      bedrooms: defaults.bedrooms ?? "",
      bathrooms: defaults.bathrooms ?? "",
      sizeSqm: defaults.sizeSqm ?? "",
      floor: defaults.floor ?? "",
      yearBuilt: defaults.yearBuilt ?? "",
      furnished: defaults.furnished ?? false,
      amenities: defaults.amenities ?? [],
      description: defaults.description ?? "",
      contactEmail: defaults.contactEmail ?? "",
      contactPhone: defaults.contactPhone ?? "",
    };
    if (state.status === "error" && state.values) return { ...base, ...state.values };
    return base;
  }, [defaults, state.status, state.values]);

  useEffect(() => {
    if (state.status === "success" && state.propertyId) {
      setPropertyId(state.propertyId);
      if (state.message?.includes("live") || state.message?.includes("Published")) {
        router.push(`/listing/${state.propertyId}`);
        return;
      }
    }
  }, [state, router]);

  const stepIndex = WIZARD_STEPS.indexOf(step);
  const formId = "account-property-wizard-form";

  function collectFormSnapshot(form: HTMLFormElement): Record<string, unknown> {
    const fd = new FormData(form);
    const amenities = fd.getAll("amenities").map(String);
    return {
      transactionType: fd.get("transactionType"),
      propertyType: fd.get("propertyType"),
      city: fd.get("city"),
      title: fd.get("title"),
      amenities,
    };
  }

  function goNext(form: HTMLFormElement) {
    const snap = collectFormSnapshot(form);
    const v = validateWizardStep(step, snap);
    if (!v.ok) {
      setLocalError(v.message);
      return;
    }
    setLocalError(null);
    const i = WIZARD_STEPS.indexOf(step);
    if (i < WIZARD_STEPS.length - 1) setStep(WIZARD_STEPS[i + 1]!);
  }

  function goBack() {
    setLocalError(null);
    const i = WIZARD_STEPS.indexOf(step);
    if (i > 0) setStep(WIZARD_STEPS[i - 1]!);
  }

  if (state.status === "success" && state.message?.includes("live")) {
    return <Alert tone="success">{state.message}</Alert>;
  }

  return (
    <div className="account-wizard space-y-6">
      <ol className="flex flex-wrap gap-2 text-[11px] font-medium text-muted-foreground" aria-label="Progress">
        {WIZARD_STEPS.map((s, i) => (
          <li
            key={s}
            className={cn(
              "rounded-full border px-2.5 py-1 capitalize",
              i === stepIndex
                ? "border-brand bg-brand-subtle text-foreground"
                : i < stepIndex
                  ? "border-border text-foreground"
                  : "border-transparent bg-muted/40",
            )}
          >
            {i + 1}. {s.replace(/([A-Z])/g, " $1")}
          </li>
        ))}
      </ol>

      {(localError || (state.status === "error" && state.message)) && (
        <Alert tone="danger">{localError ?? state.message}</Alert>
      )}
      {state.status === "success" && state.message && !state.message.includes("live") ? (
        <Alert tone="success">{state.message}</Alert>
      ) : null}

      <form id={formId} action={action} encType="multipart/form-data" className="space-y-5" noValidate>
        <input type="hidden" name="website" value="" tabIndex={-1} autoComplete="off" />
        <input type="hidden" name="currency" value={fieldValues.currency} />
        {propertyId ? <input type="hidden" name="propertyId" value={propertyId} /> : null}

        <fieldset className={cn("space-y-3", step !== "transaction" && "hidden")} hidden={step !== "transaction"}>
            <legend className="font-display text-lg font-semibold">{f.listingType}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {TRANSACTION_TYPES.map((tx) => (
                <label
                  key={tx}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-4 has-checked:border-brand has-checked:bg-brand-subtle"
                >
                  <input
                    type="radio"
                    name="transactionType"
                    value={tx}
                    defaultChecked={fieldValues.transactionType === tx}
                    className="size-4"
                  />
                  <span className="font-medium">{TRANSACTION_LABELS[tx]}</span>
                </label>
              ))}
            </div>
        </fieldset>

        <fieldset className={cn("space-y-3", step !== "propertyType" && "hidden")} hidden={step !== "propertyType"}>
            <legend className="font-display text-lg font-semibold">{f.propertyType}</legend>
            <select
              name="propertyType"
              className={selectClass}
              defaultValue={fieldValues.propertyType}
              required
            >
              <option value="" disabled>
                {f.choosePropertyType}
              </option>
              {PROPERTY_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {PROPERTY_TYPE_LABELS[pt]}
                </option>
              ))}
            </select>
        </fieldset>

        <div className={cn("space-y-4", step !== "location" && "hidden")} hidden={step !== "location"}>
            <h2 className="font-display text-lg font-semibold">Location</h2>
            <Field label={f.city} error={state.fieldErrors?.city} required>
              {({ id }) => (
                <KosovoCitySelect id={id} name="city" defaultValue={fieldValues.city} />
              )}
            </Field>
            <Field label={f.neighborhood} error={state.fieldErrors?.neighborhood}>
              {({ id }) => (
                <Input id={id} name="neighborhood" defaultValue={fieldValues.neighborhood} />
              )}
            </Field>
            <Field label="Street address (optional)">
              {({ id }) => (
                <Input id={id} name="addressLine1" defaultValue={fieldValues.addressLine1} />
              )}
            </Field>
        </div>

        <div className={cn("space-y-4", step !== "specs" && "hidden")} hidden={step !== "specs"}>
            <h2 className="font-display text-lg font-semibold">Specifications</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={f.bedrooms}>
                {({ id }) => (
                  <Input id={id} name="bedrooms" type="number" min={0} defaultValue={fieldValues.bedrooms} />
                )}
              </Field>
              <Field label={f.bathrooms}>
                {({ id }) => (
                  <Input
                    id={id}
                    name="bathrooms"
                    type="number"
                    min={0}
                    step="0.5"
                    defaultValue={fieldValues.bathrooms}
                  />
                )}
              </Field>
              <Field label={f.size}>
                {({ id }) => (
                  <Input id={id} name="sizeSqm" type="number" min={0} defaultValue={fieldValues.sizeSqm} />
                )}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Floor (optional)">
                {({ id }) => <Input id={id} name="floor" type="number" defaultValue={fieldValues.floor} />}
              </Field>
              <Field label="Year built (optional)">
                {({ id }) => (
                  <Input id={id} name="yearBuilt" type="number" defaultValue={fieldValues.yearBuilt} />
                )}
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                name="furnished"
                value="on"
                defaultChecked={fieldValues.furnished}
                className="size-4 rounded border-border"
              />
              Furnished
            </label>
            <div>
              <Label>Amenities</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {AMENITIES.map((a) => (
                  <label
                    key={a}
                    className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-[12px]"
                  >
                    <input
                      type="checkbox"
                      name="amenities"
                      value={a}
                      defaultChecked={fieldValues.amenities.includes(a)}
                    />
                    {AMENITY_LABELS[a]}
                  </label>
                ))}
              </div>
            </div>
        </div>

        <div className={cn(step !== "price" && "hidden")} hidden={step !== "price"}>
          <Field label={f.price} error={state.fieldErrors?.price}>
            {({ id }) => (
              <Input id={id} name="price" type="number" min={0} defaultValue={fieldValues.price} />
            )}
          </Field>
        </div>

        <div className={cn("space-y-4", step !== "description" && "hidden")} hidden={step !== "description"}>
            <Field label={f.title} error={state.fieldErrors?.title} required>
              {({ id }) => <Input id={id} name="title" defaultValue={fieldValues.title} required />}
            </Field>
            <Field label={f.description} error={state.fieldErrors?.description}>
              {({ id }) => (
                <Textarea id={id} name="description" rows={5} defaultValue={fieldValues.description} />
              )}
            </Field>
        </div>

        <div className={cn("space-y-3", step !== "photos" && "hidden")} hidden={step !== "photos"}>
            <h2 className="font-display text-lg font-semibold">{f.photos}</h2>
            {!storageReady ? (
              <p className="text-[13px] text-muted-foreground">{f.photosDisabled}</p>
            ) : (
              <AccountPropertyPhotoPicker
                formId={formId}
                disabled={pending}
                labels={{
                  choose: f.photosChoose,
                  addMore: f.photosAddMore,
                  hint: f.photosHint,
                  selected: f.photosSelected,
                }}
              />
            )}
        </div>

        <div
          className={cn("space-y-4 rounded-xl border border-border p-4", step !== "contact" && "hidden")}
          hidden={step !== "contact"}
        >
            <h2 className="font-display text-lg font-semibold">{f.contact}</h2>
            <Field label={f.email} error={state.fieldErrors?.contactEmail}>
              {({ id }) => (
                <Input
                  id={id}
                  name="contactEmail"
                  type="email"
                  defaultValue={fieldValues.contactEmail}
                  autoComplete="email"
                />
              )}
            </Field>
            <Field label={f.phone} hint={f.phoneHint} error={state.fieldErrors?.contactPhone}>
              {({ id }) => (
                <Input id={id} name="contactPhone" type="tel" defaultValue={fieldValues.contactPhone} />
              )}
            </Field>
        </div>

        <div
          className={cn(
            "space-y-3 rounded-xl border border-border bg-surface/60 p-5 text-[14px]",
            step !== "preview" && "hidden",
          )}
          hidden={step !== "preview"}
        >
            <h2 className="font-display text-lg font-semibold">Preview</h2>
            <p className="text-muted-foreground">
              Review your listing, then publish. You can save a draft anytime before publishing.
            </p>
            <p className="text-[13px] text-foreground">
              When you publish, we use all details entered in the steps above. Go back to adjust anything.
            </p>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:flex-wrap">
          {stepIndex > 0 ? (
            <Button type="button" variant="secondary" onClick={goBack} disabled={pending}>
              Back
            </Button>
          ) : null}
          {step !== "preview" ? (
            <Button
              type="button"
              onClick={() => {
                const form = document.getElementById(formId) as HTMLFormElement | null;
                if (form) goNext(form);
              }}
            >
              Continue
            </Button>
          ) : null}
          {step !== "transaction" && step !== "propertyType" ? (
            <Button
              type="submit"
              name="wizardIntent"
              value="draft"
              variant="secondary"
              loading={pending}
            >
              Save draft
            </Button>
          ) : null}
          {step === "preview" ? (
            <Button type="submit" name="wizardIntent" value="publish" loading={pending}>
              {f.publish}
            </Button>
          ) : null}
          <Button type="button" variant="ghost" asChild>
            <Link href="/account/properties">Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}