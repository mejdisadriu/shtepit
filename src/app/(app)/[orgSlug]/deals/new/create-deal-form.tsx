"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  createDealAction,
  type DealActionState,
} from "@/app/(app)/[orgSlug]/deals/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { COMMISSION_TYPES, COMMISSION_TYPE_LABELS } from "@/lib/deals/domain";
import { TRANSACTION_LABELS, TRANSACTION_TYPES } from "@/lib/properties/domain";

const selectClass =
  "h-9 w-full rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]";

type PropertyOption = { id: string; title: string; transactionType: string; price: string | null };

export function CreateDealForm(props: {
  orgSlug: string;
  clientId: string;
  clientName: string;
  propertyId?: string;
  properties: PropertyOption[];
  members: { userId: string; name: string }[];
  defaultAgentId: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createDealAction, {
    status: "idle",
  } satisfies DealActionState);
  const [propertyId, setPropertyId] = useState(
    props.propertyId ?? props.properties[0]?.id ?? "",
  );

  useEffect(() => {
    if (state.status === "success" && state.dealId) {
      toast.success(state.message);
      router.push(`/${props.orgSlug}/deals/${state.dealId}`);
    }
  }, [state, props.orgSlug, router]);

  const selected = props.properties.find((p) => p.id === propertyId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>New deal</CardTitle>
        <p className="text-[13px] text-muted-foreground">
          For client{" "}
          <Link href={`/${props.orgSlug}/clients/${props.clientId}`} className="text-brand">
            {props.clientName}
          </Link>
        </p>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="orgSlug" value={props.orgSlug} />
          <input type="hidden" name="clientId" value={props.clientId} />
          <input type="hidden" name="propertyId" value={propertyId} />

          <div className="space-y-1.5">
            <span className="text-[13px] font-medium">Property</span>
            <select
              className={selectClass}
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              required
            >
              {props.properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                  {p.price ? ` · ${p.price}` : ""}
                </option>
              ))}
            </select>
          </div>

          <Field label="Transaction type">
            {({ id }) => (
              <select
                id={id}
                name="transactionType"
                className={selectClass}
                defaultValue={selected?.transactionType ?? "sale"}
              >
                {TRANSACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TRANSACTION_LABELS[t]}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Agreed price">
              {({ id, describedBy }) => (
                <Input id={id} name="agreedPrice" inputMode="decimal" aria-describedby={describedBy} />
              )}
            </Field>
            <Field label="Currency">
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  name="currency"
                  defaultValue="EUR"
                  maxLength={8}
                  aria-describedby={describedBy}
                />
              )}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Commission type">
              {({ id }) => (
                <select id={id} name="commissionType" className={selectClass} defaultValue="percentage">
                  {COMMISSION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {COMMISSION_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Commission value">
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  name="commissionValue"
                  placeholder="e.g. 3 or 1500"
                  aria-describedby={describedBy}
                />
              )}
            </Field>
          </div>

          <Field label="Expected close date">
            {({ id, describedBy }) => (
              <Input id={id} name="expectedCloseDate" type="date" aria-describedby={describedBy} />
            )}
          </Field>

          <Field label="Assigned agent">
            {({ id }) => (
              <select
                id={id}
                name="assignedAgentId"
                className={selectClass}
                defaultValue={props.defaultAgentId}
              >
                {props.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field label="Notes">
            {({ id, describedBy }) => (
              <Textarea id={id} name="notes" rows={3} aria-describedby={describedBy} />
            )}
          </Field>

          {state.status === "error" && state.message ? (
            <p className="text-[13px] text-danger">{state.message}</p>
          ) : null}

          <Button type="submit" variant="primary" disabled={pending || !propertyId}>
            Create deal
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
