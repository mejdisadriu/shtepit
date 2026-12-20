"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  createAccountPropertyAction,
  updateAccountPropertyAction,
} from "@/app/(consumer-account)/account/actions";
import { initialAccountPropertyActionState } from "@/app/(consumer-account)/account/action-state";
import { AccountPriceInsightFormWatcher } from "@/components/account/account-price-insight-form-watcher";
import { AccountPropertyPhotoPicker } from "@/components/account/account-property-photo-picker";
import { KosovoCitySelect } from "@/components/geo/kosovo-city-select";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { Field, Label } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  TRANSACTION_LABELS,
  TRANSACTION_TYPES,
} from "@/lib/properties/domain";
import type { AccountPropertyFormValues } from "@/lib/validation/account-property";

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm font-medium text-foreground";

export type AccountPropertyFormDefaults = Partial<AccountPropertyFormValues> & {
  propertyId?: string;
};

export function AccountPropertyForm({
  mode,
  storageReady,
  defaults = {},
  showPriceInsight,
}: {
  mode: "create" | "edit";
  storageReady: boolean;
  defaults?: AccountPropertyFormDefaults;
  showPriceInsight?: boolean;
}) {
  const { t } = useMarketplaceLocale();
  const f = t.accountForm;
  const actionFn =
    mode === "create" ? createAccountPropertyAction : updateAccountPropertyAction;
  const [state, action, pending] = useActionState(actionFn, initialAccountPropertyActionState);
  const formId = mode === "create" ? "account-create-property-form" : "account-edit-property-form";

  const emptyValues: AccountPropertyFormValues = {
    title: "",
    transactionType: "sale",
    propertyType: "",
    city: "",
    price: "",
    currency: "EUR",
    neighborhood: "",
    addressLine1: "",
    bedrooms: "",
    bathrooms: "",
    sizeSqm: "",
    floor: "",
    yearBuilt: "",
    furnished: false,
    amenities: [],
    description: "",
    contactEmail: "",
    contactPhone: "",
  };
  const fieldValues: AccountPropertyFormValues =
    state.status === "error" && state.values
      ? { ...emptyValues, ...defaults, ...state.values }
      : { ...emptyValues, ...defaults };
  const formRestoreKey =
    state.status === "error" && state.values
      ? `restore-${fieldValues.title}-${fieldValues.city}-${fieldValues.propertyType}`
      : "initial";

  const showErrorBanner =
    state.status === "error" &&
    (state.message || (state.fieldErrors && Object.keys(state.fieldErrors).length > 0));

  if (state.status === "success" && state.propertyId && mode === "create") {
    return (
      <div className="space-y-4">
        <Alert tone="success">{state.message ?? "Listing saved."}</Alert>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild>
            <Link href={`/listing/${state.propertyId}`}>{f.successView}</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/account/properties">{f.successAll}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {state.status === "success" && mode === "edit" ? (
        <Alert tone="success">{state.message ?? "Listing updated."}</Alert>
      ) : null}

      <Card className="border-border/80">
        <CardHeader>
          <CardTitle>{mode === "create" ? f.addTitle : f.editTitle}</CardTitle>
          <p className="text-[13px] text-muted-foreground">{f.requiredHint}</p>
          <p className="text-[12px] text-muted-foreground">{f.intro}</p>
          <p className="text-[12px] text-muted-foreground">{f.emailHint}</p>
        </CardHeader>
        <CardContent>
          <form
            key={mode === "create" ? formRestoreKey : "edit"}
            id={formId}
            action={action}
            encType="multipart/form-data"
            className="space-y-5"
            noValidate
          >
            <input type="hidden" name="website" value="" tabIndex={-1} autoComplete="off" />
            {mode === "edit" && defaults.propertyId ? (
              <input type="hidden" name="propertyId" value={defaults.propertyId} />
            ) : null}

            {showErrorBanner ? (
              <Alert tone="danger">{state.message ?? f.fixFields}</Alert>
            ) : null}

            <Field label={f.title} error={state.fieldErrors?.title} required>
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  name="title"
                  defaultValue={fieldValues.title}
                  aria-describedby={describedBy}
                  placeholder="e.g. 2-bedroom apartment in center"
                />
              )}
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={f.listingType} error={state.fieldErrors?.transactionType} required>
                {({ id }) => (
                  <select
                    id={id}
                    name="transactionType"
                    className={selectClass}
                    defaultValue={fieldValues.transactionType ?? "sale"}
                  >
                    {TRANSACTION_TYPES.map((tx) => (
                      <option key={tx} value={tx}>
                        {TRANSACTION_LABELS[tx]}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label={f.propertyType} error={state.fieldErrors?.propertyType} required>
                {({ id }) => (
                  <select
                    id={id}
                    name="propertyType"
                    className={selectClass}
                    defaultValue={fieldValues.propertyType ?? ""}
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
                )}
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={f.price} error={state.fieldErrors?.price}>
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    name="price"
                    type="number"
                    min={0}
                    step="1"
                    defaultValue={fieldValues.price}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
              <input type="hidden" name="currency" value={fieldValues.currency ?? "EUR"} />
              <Field label={f.city} error={state.fieldErrors?.city} required>
                {({ id }) => (
                  <KosovoCitySelect id={id} defaultValue={fieldValues.city} />
                )}
              </Field>
            </div>

            <Field label={f.neighborhood} error={state.fieldErrors?.neighborhood}>
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  name="neighborhood"
                  defaultValue={fieldValues.neighborhood}
                  aria-describedby={describedBy}
                />
              )}
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={f.bedrooms} error={state.fieldErrors?.bedrooms}>
                {({ id }) => (
                  <Input
                    id={id}
                    name="bedrooms"
                    type="number"
                    min={0}
                    step="1"
                    defaultValue={fieldValues.bedrooms}
                  />
                )}
              </Field>
              <Field label={f.bathrooms} error={state.fieldErrors?.bathrooms}>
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
              <Field label={f.size} error={state.fieldErrors?.sizeSqm}>
                {({ id }) => (
                  <Input
                    id={id}
                    name="sizeSqm"
                    type="number"
                    min={0}
                    step="1"
                    defaultValue={fieldValues.sizeSqm}
                  />
                )}
              </Field>
            </div>

            <Field label={f.description} error={state.fieldErrors?.description}>
              {({ id, describedBy }) => (
                <Textarea
                  id={id}
                  name="description"
                  rows={4}
                  defaultValue={fieldValues.description}
                  aria-describedby={describedBy}
                />
              )}
            </Field>

            <div className="rounded-[var(--radius-lg)] border border-border/80 bg-surface/50 p-4 space-y-4">
              <p className="text-[13px] font-medium text-foreground">{f.contact}</p>
              <Field label={f.email} error={state.fieldErrors?.contactEmail}>
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    name="contactEmail"
                    type="text"
                    inputMode="email"
                    autoComplete="email"
                    defaultValue={fieldValues.contactEmail}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
              <Field label={f.phone} hint={f.phoneHint} error={state.fieldErrors?.contactPhone}>
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    name="contactPhone"
                    type="tel"
                    autoComplete="tel"
                    defaultValue={fieldValues.contactPhone}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
            </div>

            <Button type="submit" loading={pending} className="w-full sm:w-auto">
              {mode === "create" ? f.publish : f.save}
            </Button>
          </form>

          {mode === "create" ? (
            <div className="mt-5">
              <Label>{f.photos}</Label>
              {!storageReady ? (
                <p className="mt-1 text-[12px] text-muted-foreground">{f.photosDisabled}</p>
              ) : (
                <div className="mt-2">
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
                </div>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {showPriceInsight && defaults.propertyId ? (
        <AccountPriceInsightFormWatcher propertyId={defaults.propertyId} formId={formId} />
      ) : null}
    </div>
  );
}
