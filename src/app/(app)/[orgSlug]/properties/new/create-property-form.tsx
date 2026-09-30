"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { createPropertyAction } from "@/app/(app)/[orgSlug]/properties/actions";
import { initialPropertyActionState } from "@/app/(app)/[orgSlug]/properties/action-state";
import { PriceInsightFormWatcher } from "@/components/market-intelligence/price-insight-panel";
import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { AgencyIosBackBar } from "@/components/shell/agency-ios-back-bar";
import { KosovoCitySelect } from "@/components/geo/kosovo-city-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { Field, Label } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  AMENITIES,
  AMENITY_LABELS,
  PROPERTY_STATUSES,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  TRANSACTION_TYPES,
  TRANSACTION_LABELS,
} from "@/lib/properties/domain";

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm font-medium text-foreground";

export function CreatePropertyForm({
  orgSlug,
  storageReady,
}: {
  orgSlug: string;
  storageReady: boolean;
}) {
  const router = useRouter();
  const { app: t } = useAppLocale();
  const [state, action, pending] = useActionState(createPropertyAction, initialPropertyActionState);

  useEffect(() => {
    if (state.status === "success" && state.propertyId) {
      toast.success(state.message);
      router.push(`/${orgSlug}/properties/${state.propertyId}`);
    } else if (state.status === "error" && state.message) {
      toast.error(state.message);
    }
  }, [orgSlug, router, state]);

  return (
    <div className="space-y-6">
      <AgencyIosBackBar href={`/${orgSlug}/properties`} label={t.nav.items.properties} />

      <Alert tone="info">
        <p className="font-semibold text-foreground">{t.properties.marketplaceTitle}</p>
        <p className="mt-1 text-[13px] leading-relaxed">{t.properties.marketplaceBody}</p>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="max-w-3xl border-border/80 lg:col-span-2">
          <CardHeader>
            <CardTitle>New listing</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              id="create-property-form"
              action={action}
              encType="multipart/form-data"
              className="space-y-6"
            >
              <input type="hidden" name="orgSlug" value={orgSlug} />

              <Field label="Title" error={state.fieldErrors?.title} required>
                {({ id, describedBy }) => (
                  <Input id={id} name="title" required aria-describedby={describedBy} autoFocus />
                )}
              </Field>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="status">Status</Label>
                  <select id="status" name="status" className={selectClass} defaultValue="draft">
                    {PROPERTY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {PROPERTY_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="transactionType">Transaction</Label>
                  <select
                    id="transactionType"
                    name="transactionType"
                    className={selectClass}
                    defaultValue="sale"
                  >
                    {TRANSACTION_TYPES.map((tx) => (
                      <option key={tx} value={tx}>
                        {TRANSACTION_LABELS[tx]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="propertyType">Type</Label>
                  <select id="propertyType" name="propertyType" className={selectClass} defaultValue="">
                    <option value="">Not set</option>
                    {PROPERTY_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {PROPERTY_TYPE_LABELS[pt]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Field
                label={t.properties.createPhotosLabel}
                hint={
                  storageReady ? t.properties.createPhotosHint : t.properties.createPhotosStorageOff
                }
              >
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    name="photos"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    multiple
                    disabled={!storageReady}
                    aria-describedby={describedBy}
                    className="text-[13px] file:mr-3 file:rounded-[var(--radius-md)] file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-[13px] file:font-semibold file:text-foreground"
                  />
                )}
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Price">
                  {({ id }) => <Input id={id} name="price" inputMode="decimal" />}
                </Field>
                <Field label="Currency">
                  {({ id }) => <Input id={id} name="currency" defaultValue="EUR" />}
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Address">
                  {({ id }) => <Input id={id} name="addressLine1" />}
                </Field>
                <Field label="City" error={state.fieldErrors?.city} required>
                  {({ id }) => (
                    <KosovoCitySelect id={id} name="city" required placeholder="Choose city" />
                  )}
                </Field>
                <Field label="Neighborhood">
                  {({ id }) => <Input id={id} name="neighborhood" />}
                </Field>
                <Field label="Country">
                  {({ id }) => <Input id={id} name="country" defaultValue="Kosovo" />}
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <Field label="Bedrooms">
                  {({ id }) => <Input id={id} name="bedrooms" inputMode="numeric" />}
                </Field>
                <Field label="Bathrooms">
                  {({ id }) => <Input id={id} name="bathrooms" inputMode="decimal" />}
                </Field>
                <Field label="Size (m²)">
                  {({ id }) => <Input id={id} name="sizeSqm" inputMode="decimal" />}
                </Field>
                <Field label="Floor">
                  {({ id }) => <Input id={id} name="floor" inputMode="numeric" />}
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Year built">
                  {({ id }) => <Input id={id} name="yearBuilt" inputMode="numeric" />}
                </Field>
                <Field label="Parking">
                  {({ id }) => <Input id={id} name="parking" placeholder="Garage, street…" />}
                </Field>
                <div className="flex items-end gap-2 pb-2">
                  <input type="checkbox" id="furnished" name="furnished" value="true" />
                  <Label htmlFor="furnished">Furnished</Label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Latitude">
                  {({ id }) => <Input id={id} name="latitude" inputMode="decimal" />}
                </Field>
                <Field label="Longitude">
                  {({ id }) => <Input id={id} name="longitude" inputMode="decimal" />}
                </Field>
              </div>

              <div className="space-y-1.5">
                <Label>Amenities</Label>
                <div className="flex flex-wrap gap-2">
                  {AMENITIES.map((a) => (
                    <label
                      key={a}
                      className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[12px] font-medium text-foreground"
                    >
                      <input type="checkbox" name="amenities[]" value={a} />
                      {AMENITY_LABELS[a]}
                    </label>
                  ))}
                </div>
              </div>

              <Field label="Description">
                {({ id }) => <Textarea id={id} name="description" rows={5} />}
              </Field>

              <Field
                label="WhatsApp for this listing (optional)"
                hint="Shown on Shtepit only when set. Use +383… format."
                error={state.fieldErrors?.marketplaceWhatsappPhone}
              >
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    name="marketplaceWhatsappPhone"
                    inputMode="tel"
                    placeholder="+38344123456"
                    aria-describedby={describedBy}
                  />
                )}
              </Field>

              <div className="flex gap-2">
                <Button type="submit" variant="primary" loading={pending}>
                  Create listing
                </Button>
                <Button asChild variant="secondary">
                  <Link href={`/${orgSlug}/properties`}>Cancel</Link>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <div className="lg:col-span-1">
          <PriceInsightFormWatcher orgSlug={orgSlug} formId="create-property-form" />
        </div>
      </div>
    </div>
  );
}
