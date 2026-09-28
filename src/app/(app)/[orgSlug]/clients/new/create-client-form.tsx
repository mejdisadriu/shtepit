"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { createClientAction } from "@/app/(app)/[orgSlug]/crm/actions";
import { initialCrmActionState } from "@/app/(app)/[orgSlug]/crm/action-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import {
  LANGUAGES,
  LANGUAGE_LABELS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  SOURCES,
  SOURCE_LABELS,
  STAGE_LABELS,
  URGENCIES,
  URGENCY_LABELS,
  parseStage,
} from "@/lib/crm/domain";
import { TRANSACTION_TYPES, TRANSACTION_LABELS } from "@/lib/properties/domain";

type MemberOption = { userId: string; name: string };

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm";

export function CreateClientForm({
  orgSlug,
  members,
  canAssign,
}: {
  orgSlug: string;
  members: MemberOption[];
  canAssign: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultStage = parseStage(searchParams.get("stage") ?? "new");

  const [state, action, pending] = useActionState(createClientAction, initialCrmActionState);

  useEffect(() => {
    if (state.status === "success" && state.clientId) {
      toast.success(state.message);
      router.push(`/${orgSlug}/clients/${state.clientId}`);
    } else if (state.status === "error" && state.message) {
      toast.error(state.message);
    }
  }, [orgSlug, router, state]);

  return (
    <Card className="max-w-2xl border-border/80">
      <CardHeader>
        <CardTitle>New record</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-5">
          <input type="hidden" name="orgSlug" value={orgSlug} />
          <input type="hidden" name="stage" value={defaultStage} />

          <Field label="Name" error={state.fieldErrors?.name} required>
            {({ id, describedBy }) => (
              <Input id={id} name="name" aria-describedby={describedBy} required autoFocus />
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" error={state.fieldErrors?.email}>
              {({ id, describedBy }) => (
                <Input id={id} name="email" type="email" aria-describedby={describedBy} />
              )}
            </Field>
            <Field label="Phone" error={state.fieldErrors?.phone}>
              {({ id, describedBy }) => (
                <Input id={id} name="phone" aria-describedby={describedBy} />
              )}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="preferredLanguage">Preferred language</Label>
              <select id="preferredLanguage" name="preferredLanguage" className={selectClass} defaultValue="">
                <option value="">Not set</option>
                {LANGUAGES.map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="source">Source</Label>
              <select id="source" name="source" className={selectClass} defaultValue="">
                <option value="">Unknown</option>
                {SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {SOURCE_LABELS[source]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Budget min (EUR)">
              {({ id }) => <Input id={id} name="budgetMin" inputMode="decimal" />}
            </Field>
            <Field label="Budget max (EUR)">
              {({ id }) => <Input id={id} name="budgetMax" inputMode="decimal" />}
            </Field>
            <div className="space-y-1.5">
              <Label htmlFor="urgency">Urgency</Label>
              <select id="urgency" name="urgency" className={selectClass} defaultValue="medium">
                {URGENCIES.map((u) => (
                  <option key={u} value={u}>
                    {URGENCY_LABELS[u]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="desiredTransactionType">Looking to</Label>
            <select
              id="desiredTransactionType"
              name="desiredTransactionType"
              className={selectClass}
              defaultValue=""
            >
              <option value="">Not specified</option>
              {TRANSACTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TRANSACTION_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <Field label="Preferred locations">
            {({ id }) => (
              <Input
                id={id}
                name="preferredLocations"
                placeholder="Comma-separated, e.g. Pristina, Peja"
              />
            )}
          </Field>

          <div className="space-y-1.5">
            <Label>Property types</Label>
            <div className="flex flex-wrap gap-2">
              {PROPERTY_TYPES.map((type) => (
                <label
                  key={type}
                  className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[12px]"
                >
                  <input type="checkbox" name="propertyTypes[]" value={type} />
                  {PROPERTY_TYPE_LABELS[type]}
                </label>
              ))}
            </div>
          </div>

          <Field label="Requirements" error={state.fieldErrors?.requirements}>
            {({ id, describedBy }) => (
              <Textarea id={id} name="requirements" rows={4} aria-describedby={describedBy} />
            )}
          </Field>

          <div className="space-y-3 rounded-[var(--radius-md)] border border-border p-4">
            <p className="text-[13px] font-semibold text-foreground">WhatsApp match alerts</p>
            <p className="text-[12px] text-muted-foreground">
              Optional. When a new listing matches this client (70%+), Shtëpit can notify them on
              WhatsApp if they opted in.
            </p>
            <Field label="WhatsApp number" error={state.fieldErrors?.whatsappPhone}>
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  name="whatsappPhone"
                  placeholder="+38344123456"
                  aria-describedby={describedBy}
                />
              )}
            </Field>
            <label className="flex items-start gap-3 text-[13px]">
              <input type="checkbox" name="whatsappConsent" value="on" className="mt-0.5" />
              <span>
                Client agrees to receive WhatsApp messages from this agency about matching
                listings
              </span>
            </label>
          </div>

          {canAssign ? (
            <div className="space-y-1.5">
              <Label htmlFor="assignedAgentId">Assigned agent</Label>
              <select id="assignedAgentId" name="assignedAgentId" className={selectClass} defaultValue="">
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <p className="text-[12px] text-muted-foreground">
            Stage on create: <strong>{STAGE_LABELS[defaultStage]}</strong>
          </p>

          <div className="flex gap-2">
            <Button type="submit" variant="primary" loading={pending}>
              Create
            </Button>
            <Button asChild variant="ghost">
              <Link href={`/${orgSlug}/leads`}>Cancel</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
