"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  submitGuestPropertyListingAction,
} from "@/app/(marketplace)/marketplace/actions";
import { initialGuestListingActionState } from "@/app/(marketplace)/marketplace/action-state";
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
  TRANSACTION_TYPES,
  TRANSACTION_LABELS,
} from "@/lib/properties/domain";

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm font-medium text-foreground";

export function GuestPrivateListingForm() {
  const { t } = useMarketplaceLocale();
  const [state, action, pending] = useActionState(
    submitGuestPropertyListingAction,
    initialGuestListingActionState,
  );

  if (state.status === "success") {
    return <Alert tone="success">{state.message}</Alert>;
  }

  return (
    <form action={action} className="space-y-6">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {state.status === "error" && state.message ? (
        <Alert tone="danger">{state.message}</Alert>
      ) : null}

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            {t.guestListing.contactHeading}
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">{t.guestListing.contactHint}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.guestListing.contactName} error={state.fieldErrors?.contactName} required>
            {({ id, describedBy }) => (
              <Input
                id={id}
                name="contactName"
                required
                autoComplete="name"
                aria-describedby={describedBy}
              />
            )}
          </Field>
          <Field label={t.guestListing.contactEmail} error={state.fieldErrors?.contactEmail} required>
            {({ id, describedBy }) => (
              <Input
                id={id}
                name="contactEmail"
                type="email"
                required
                autoComplete="email"
                aria-describedby={describedBy}
              />
            )}
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.guestListing.contactPhone} error={state.fieldErrors?.contactPhone}>
            {({ id, describedBy }) => (
              <Input
                id={id}
                name="contactPhone"
                type="tel"
                autoComplete="tel"
                aria-describedby={describedBy}
              />
            )}
          </Field>
          <Field
            label={t.guestListing.whatsappPhone}
            hint={t.guestListing.whatsappHint}
            error={state.fieldErrors?.whatsappPhone}
          >
            {({ id, describedBy }) => (
              <Input
                id={id}
                name="whatsappPhone"
                type="tel"
                placeholder="+38344123456"
                aria-describedby={describedBy}
              />
            )}
          </Field>
        </div>
      </section>

      <section className="space-y-4 border-t border-border pt-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            {t.guestListing.propertyHeading}
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">{t.guestListing.propertyHint}</p>
        </div>

        <Field label={t.guestListing.title} error={state.fieldErrors?.title} required>
          {({ id, describedBy }) => (
            <Input id={id} name="title" required aria-describedby={describedBy} autoFocus />
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="transactionType">{t.guestListing.transaction}</Label>
            <select id="transactionType" name="transactionType" className={selectClass} defaultValue="sale">
              {TRANSACTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TRANSACTION_LABELS[type]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="propertyType">{t.guestListing.propertyType}</Label>
            <select id="propertyType" name="propertyType" className={selectClass} defaultValue="">
              <option value="">{t.guestListing.anyType}</option>
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {PROPERTY_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.guestListing.price} error={state.fieldErrors?.price}>
            {({ id, describedBy }) => (
              <Input id={id} name="price" type="number" min={0} step="1" aria-describedby={describedBy} />
            )}
          </Field>
          <Field label={t.guestListing.city} error={state.fieldErrors?.city} required>
            {({ id, describedBy }) => (
              <Input id={id} name="city" required aria-describedby={describedBy} />
            )}
          </Field>
          <Field label={t.guestListing.neighborhood} error={state.fieldErrors?.neighborhood}>
            {({ id, describedBy }) => (
              <Input id={id} name="neighborhood" aria-describedby={describedBy} />
            )}
          </Field>
        </div>

        <Field label={t.guestListing.address} error={state.fieldErrors?.addressLine1}>
          {({ id, describedBy }) => (
            <Input id={id} name="addressLine1" aria-describedby={describedBy} />
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-4">
          <Field label={t.guestListing.bedrooms} error={state.fieldErrors?.bedrooms}>
            {({ id, describedBy }) => (
              <Input id={id} name="bedrooms" type="number" min={0} aria-describedby={describedBy} />
            )}
          </Field>
          <Field label={t.guestListing.bathrooms} error={state.fieldErrors?.bathrooms}>
            {({ id, describedBy }) => (
              <Input
                id={id}
                name="bathrooms"
                type="number"
                min={0}
                step="0.5"
                aria-describedby={describedBy}
              />
            )}
          </Field>
          <Field label={t.guestListing.sizeSqm} error={state.fieldErrors?.sizeSqm}>
            {({ id, describedBy }) => (
              <Input id={id} name="sizeSqm" type="number" min={0} aria-describedby={describedBy} />
            )}
          </Field>
          <Field label={t.guestListing.floor} error={state.fieldErrors?.floor}>
            {({ id, describedBy }) => (
              <Input id={id} name="floor" type="number" aria-describedby={describedBy} />
            )}
          </Field>
        </div>

        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" name="furnished" value="on" className="size-4 rounded border-border" />
          {t.guestListing.furnished}
        </label>

        <div className="space-y-2">
          <p className="text-[13px] font-medium text-foreground">{t.guestListing.amenities}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {AMENITIES.map((amenity) => (
              <label key={amenity} className="flex items-center gap-2 text-[13px] text-foreground">
                <input type="checkbox" name="amenities" value={amenity} className="size-4 rounded border-border" />
                {AMENITY_LABELS[amenity]}
              </label>
            ))}
          </div>
        </div>

        <Field label={t.guestListing.description} error={state.fieldErrors?.description}>
          {({ id, describedBy }) => (
            <Textarea id={id} name="description" rows={5} aria-describedby={describedBy} />
          )}
        </Field>
      </section>

      <div className="space-y-3 border-t border-border pt-6">
        <Button type="submit" loading={pending} className="w-full sm:w-auto">
          {t.guestListing.submit}
        </Button>
        <p className="text-[12px] text-muted-foreground">
          {t.guestListing.agencyHint}{" "}
          <Link href="/sign-in" className="font-medium text-brand hover:underline">
            {t.guestListing.agencySignIn}
          </Link>
        </p>
      </div>
    </form>
  );
}
