"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { updatePropertyAction } from "@/app/(app)/[orgSlug]/properties/actions";
import { initialPropertyActionState } from "@/app/(app)/[orgSlug]/properties/action-state";
import { KosovoCitySelect } from "@/components/geo/kosovo-city-select";
import { resolveKosovoCity } from "@/lib/geo/kosovo-cities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  type PropertyStatus,
  type PropertyType,
  type TransactionType,
} from "@/lib/properties/domain";

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm font-medium text-foreground";

export type EditPropertyValues = {
  id: string;
  title: string;
  status: PropertyStatus;
  transactionType: TransactionType;
  propertyType: PropertyType | null;
  price: string | null;
  currency: string;
  addressLine1: string | null;
  city: string | null;
  neighborhood: string | null;
  country: string | null;
  bedrooms: number | null;
  bathrooms: string | null;
  sizeSqm: string | null;
  floor: number | null;
  yearBuilt: number | null;
  parking: string | null;
  furnished: boolean;
  latitude: string | null;
  longitude: string | null;
  amenities: string[];
  description: string | null;
  marketplaceWhatsappPhone: string | null;
};

export function EditPropertyForm({
  orgSlug,
  property,
}: {
  orgSlug: string;
  property: EditPropertyValues;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(updatePropertyAction, initialPropertyActionState);

  useEffect(() => {
    if (state.status === "success") {
      toast.success(state.message);
      router.refresh();
    } else if (state.status === "error" && state.message) {
      toast.error(state.message);
    }
  }, [router, state]);

  const amenitySet = new Set(property.amenities);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Edit listing</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-5">
          <input type="hidden" name="orgSlug" value={orgSlug} />
          <input type="hidden" name="propertyId" value={property.id} />

          <Field label="Title" error={state.fieldErrors?.title} required>
            {({ id, describedBy }) => (
              <Input
                id={id}
                name="title"
                defaultValue={property.title}
                required
                aria-describedby={describedBy}
              />
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-status">Status</Label>
              <select
                id="edit-status"
                name="status"
                className={selectClass}
                defaultValue={property.status}
              >
                {PROPERTY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PROPERTY_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-transaction">Transaction</Label>
              <select
                id="edit-transaction"
                name="transactionType"
                className={selectClass}
                defaultValue={property.transactionType}
              >
                {TRANSACTION_TYPES.map((tx) => (
                  <option key={tx} value={tx}>
                    {TRANSACTION_LABELS[tx]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-type">Type</Label>
              <select
                id="edit-type"
                name="propertyType"
                className={selectClass}
                defaultValue={property.propertyType ?? ""}
              >
                <option value="">Not set</option>
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {PROPERTY_TYPE_LABELS[pt]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Price">
              {({ id }) => (
                <Input id={id} name="price" defaultValue={property.price ?? ""} inputMode="decimal" />
              )}
            </Field>
            <Field label="Currency">
              {({ id }) => (
                <Input id={id} name="currency" defaultValue={property.currency} />
              )}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Address">
              {({ id }) => (
                <Input id={id} name="addressLine1" defaultValue={property.addressLine1 ?? ""} />
              )}
            </Field>
            <Field label="City" error={state.fieldErrors?.city} required>
              {({ id }) => (
                <KosovoCitySelect
                  id={id}
                  name="city"
                  required
                  defaultValue={resolveKosovoCity(property.city ?? "") ?? property.city}
                />
              )}
            </Field>
            <Field label="Neighborhood">
              {({ id }) => (
                <Input id={id} name="neighborhood" defaultValue={property.neighborhood ?? ""} />
              )}
            </Field>
            <Field label="Country">
              {({ id }) => <Input id={id} name="country" defaultValue={property.country ?? ""} />}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Bedrooms">
              {({ id }) => (
                <Input
                  id={id}
                  name="bedrooms"
                  defaultValue={property.bedrooms ?? ""}
                  inputMode="numeric"
                />
              )}
            </Field>
            <Field label="Bathrooms">
              {({ id }) => (
                <Input
                  id={id}
                  name="bathrooms"
                  defaultValue={property.bathrooms ?? ""}
                  inputMode="decimal"
                />
              )}
            </Field>
            <Field label="Size (m²)">
              {({ id }) => (
                <Input id={id} name="sizeSqm" defaultValue={property.sizeSqm ?? ""} inputMode="decimal" />
              )}
            </Field>
            <Field label="Floor">
              {({ id }) => (
                <Input id={id} name="floor" defaultValue={property.floor ?? ""} inputMode="numeric" />
              )}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Year built">
              {({ id }) => (
                <Input
                  id={id}
                  name="yearBuilt"
                  defaultValue={property.yearBuilt ?? ""}
                  inputMode="numeric"
                />
              )}
            </Field>
            <Field label="Parking">
              {({ id }) => (
                <Input id={id} name="parking" defaultValue={property.parking ?? ""} />
              )}
            </Field>
            <div className="flex items-end gap-2 pb-2">
              <input
                type="checkbox"
                id="edit-furnished"
                name="furnished"
                value="true"
                defaultChecked={property.furnished}
              />
              <Label htmlFor="edit-furnished">Furnished</Label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Latitude">
              {({ id }) => (
                <Input id={id} name="latitude" defaultValue={property.latitude ?? ""} inputMode="decimal" />
              )}
            </Field>
            <Field label="Longitude">
              {({ id }) => (
                <Input
                  id={id}
                  name="longitude"
                  defaultValue={property.longitude ?? ""}
                  inputMode="decimal"
                />
              )}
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
                  <input
                    type="checkbox"
                    name="amenities[]"
                    value={a}
                    defaultChecked={amenitySet.has(a)}
                  />
                  {AMENITY_LABELS[a]}
                </label>
              ))}
            </div>
          </div>

          <Field label="Description">
            {({ id }) => (
              <Textarea id={id} name="description" rows={5} defaultValue={property.description ?? ""} />
            )}
          </Field>

          <Field
            label="WhatsApp for this listing (optional)"
            error={state.fieldErrors?.marketplaceWhatsappPhone}
          >
            {({ id, describedBy }) => (
              <Input
                id={id}
                name="marketplaceWhatsappPhone"
                defaultValue={property.marketplaceWhatsappPhone ?? ""}
                inputMode="tel"
                placeholder="+38344123456"
                aria-describedby={describedBy}
              />
            )}
          </Field>

          <Button type="submit" loading={pending}>
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
