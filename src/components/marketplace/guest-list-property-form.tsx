"use client";

import Link from "next/link";
import { useActionState } from "react";

import { submitGuestListingAction } from "@/app/(marketplace)/actions";
import { initialGuestListingActionState } from "@/app/(marketplace)/action-state";
import { KosovoCitySelect } from "@/components/geo/kosovo-city-select";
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

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm font-medium text-foreground";

export function GuestListPropertyForm({ storageReady }: { storageReady: boolean }) {
  const [state, action, pending] = useActionState(
    submitGuestListingAction,
    initialGuestListingActionState,
  );

  if (state.status === "success" && state.listingUrl) {
    return (
      <div className="space-y-4">
        <Alert tone="success">{state.message}</Alert>
        <div className="flex flex-col gap-2">
          <Button asChild className="w-full">
            <Link href={state.listingUrl}>Shiko listimin tënd</Link>
          </Button>
          {state.manageHref ? (
            <Button asChild variant="secondary" className="w-full">
              <Link href={state.manageHref}>Krijo llogari (lidh pronat)</Link>
            </Button>
          ) : null}
          <Link href="/" className="text-center text-[13px] font-medium text-brand hover:underline">
            Kthehu te kërkimi
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Card className="border-border/80">
      <CardHeader>
        <CardTitle>Posto pronën tënde</CardTitle>
        <p className="text-[13px] text-muted-foreground">
          Nuk ke nevojë për llogari. Email ose telefon (opsional) — nëse më vonë regjistrohesh me të
          njëjtin email, listimet lidhen me llogarinë tënde.
        </p>
      </CardHeader>
      <CardContent>
        <form action={action} encType="multipart/form-data" className="space-y-5">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" />

          {state.status === "error" && state.message ? (
            <Alert tone="danger">{state.message}</Alert>
          ) : null}

          <Field label="Titulli" error={state.fieldErrors?.title} required>
            {({ id, describedBy }) => (
              <Input
                id={id}
                name="title"
                required
                aria-describedby={describedBy}
                placeholder="p.sh. Apartament 2+1 në Qendër"
              />
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Lloji" error={state.fieldErrors?.transactionType}>
              {({ id }) => (
                <select id={id} name="transactionType" className={selectClass} defaultValue="sale">
                  {TRANSACTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TRANSACTION_LABELS[t]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Tipi i pronës" error={state.fieldErrors?.propertyType}>
              {({ id }) => (
                <select id={id} name="propertyType" className={selectClass} defaultValue="">
                  <option value="">—</option>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {PROPERTY_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Çmimi (EUR)" error={state.fieldErrors?.price}>
              {({ id, describedBy }) => (
                <Input id={id} name="price" type="number" min={0} step="1" aria-describedby={describedBy} />
              )}
            </Field>
            <Field label="Qyteti" error={state.fieldErrors?.city} required>
              {({ id }) => <KosovoCitySelect id={id} required />}
            </Field>
          </div>

          <Field label="Lagje / zona" error={state.fieldErrors?.neighborhood}>
            {({ id, describedBy }) => (
              <Input id={id} name="neighborhood" aria-describedby={describedBy} />
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Dhoma" error={state.fieldErrors?.bedrooms}>
              {({ id }) => <Input id={id} name="bedrooms" type="number" min={0} step="1" />}
            </Field>
            <Field label="Banjo" error={state.fieldErrors?.bathrooms}>
              {({ id }) => <Input id={id} name="bathrooms" type="number" min={0} step="0.5" />}
            </Field>
            <Field label="m²" error={state.fieldErrors?.sizeSqm}>
              {({ id }) => <Input id={id} name="sizeSqm" type="number" min={0} step="1" />}
            </Field>
          </div>

          <Field label="Përshkrimi" error={state.fieldErrors?.description}>
            {({ id, describedBy }) => (
              <Textarea id={id} name="description" rows={4} aria-describedby={describedBy} />
            )}
          </Field>

          <div className="rounded-[var(--radius-lg)] border border-border/80 bg-surface/50 p-4 space-y-4">
            <p className="text-[13px] font-medium text-foreground">Kontakti (opsional)</p>
            <Field
              label="Email"
              hint="Përdore të njëjtin email kur të regjistrohesh — listimet lidhen vetë."
              error={state.fieldErrors?.contactEmail}
            >
              {({ id, describedBy }) => (
                <Input id={id} name="contactEmail" type="email" autoComplete="email" aria-describedby={describedBy} />
              )}
            </Field>
            <Field
              label="Telefon / WhatsApp"
              hint="Formati ndërkombëtar, p.sh. +38344123456"
              error={state.fieldErrors?.contactPhone}
            >
              {({ id, describedBy }) => (
                <Input id={id} name="contactPhone" type="tel" autoComplete="tel" aria-describedby={describedBy} />
              )}
            </Field>
          </div>

          <div>
            <Label>Foto (opsional)</Label>
            {!storageReady ? (
              <p className="mt-1 text-[12px] text-muted-foreground">
                Ngarkimi i fotove nuk është aktiv — listimi ruhet pa foto.
              </p>
            ) : (
              <Input name="photos" type="file" accept="image/*" multiple className="mt-2" />
            )}
          </div>

          <Button type="submit" loading={pending} className="w-full">
            Publiko listimin
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
