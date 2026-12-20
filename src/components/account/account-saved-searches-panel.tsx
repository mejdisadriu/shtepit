"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  createAccountSavedSearchAction,
  deleteAccountSavedSearchAction,
} from "@/app/(consumer-account)/account/actions";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Label } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from "@/lib/crm/domain";
import type { AccountSavedSearchRow } from "@/lib/marketplace/account-saved-searches";
import type { SavedSearchCriteria } from "@/lib/marketplace/saved-search-criteria";
import { TRANSACTION_TYPES, TRANSACTION_LABELS } from "@/lib/properties/domain";

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm";

const initial = { status: "idle" as const };

function formatCriteria(criteria: SavedSearchCriteria): string {
  const parts: string[] = [];
  if (criteria.desiredTransactionType) {
    parts.push(TRANSACTION_LABELS[criteria.desiredTransactionType]);
  }
  if (criteria.preferredLocations.length) parts.push(criteria.preferredLocations.join(", "));
  if (criteria.budgetMin || criteria.budgetMax) {
    parts.push(`€${criteria.budgetMin ?? "0"} – €${criteria.budgetMax ?? "∞"}`);
  }
  if (criteria.bedroomsMin != null) parts.push(`${criteria.bedroomsMin}+ beds`);
  if (criteria.propertyTypes.length) parts.push(criteria.propertyTypes.join(", "));
  return parts.join(" · ") || "Any criteria";
}

export function AccountSavedSearchesPanel({
  searches,
  prefill,
}: {
  searches: AccountSavedSearchRow[];
  prefill: Partial<SavedSearchCriteria>;
}) {
  const router = useRouter();
  const [createState, createAction, createPending] = useActionState(
    createAccountSavedSearchAction,
    initial,
  );
  const [pending, startTransition] = useTransition();

  const locationsDefault = (prefill.preferredLocations ?? []).join(", ");

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-xl border border-border p-4">
        <h2 className="text-[15px] font-semibold">Add a search</h2>
        <p className="text-[12px] text-muted-foreground">
          Alerts go to your account email — no confirmation link required.
        </p>
        {createState.status === "success" ? (
          <Alert tone="success">{createState.message}</Alert>
        ) : null}
        {createState.status === "error" && createState.message ? (
          <Alert tone="danger">{createState.message}</Alert>
        ) : null}
        <form action={createAction} className="space-y-4">
          <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
          <div>
            <Label htmlFor="account-ss-transaction">Transaction</Label>
            <select
              id="account-ss-transaction"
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Min budget (EUR)">
              {({ id }) => (
                <Input id={id} name="budgetMin" type="number" min={0} defaultValue={prefill.budgetMin ?? ""} />
              )}
            </Field>
            <Field label="Max budget (EUR)">
              {({ id }) => (
                <Input id={id} name="budgetMax" type="number" min={0} defaultValue={prefill.budgetMax ?? ""} />
              )}
            </Field>
          </div>
          <Field label="Locations (comma-separated)">
            {({ id }) => <Input id={id} name="preferredLocations" defaultValue={locationsDefault} />}
          </Field>
          <Field label="Min bedrooms">
            {({ id }) => (
              <Input
                id={id}
                name="bedroomsMin"
                type="number"
                min={0}
                defaultValue={prefill.bedroomsMin ?? ""}
              />
            )}
          </Field>
          <div>
            <Label>Property types</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {PROPERTY_TYPES.map((pt) => (
                <label key={pt} className="inline-flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    name="propertyTypes"
                    value={pt}
                    defaultChecked={prefill.propertyTypes?.includes(pt)}
                  />
                  {PROPERTY_TYPE_LABELS[pt]}
                </label>
              ))}
            </div>
          </div>
          <Field label="Other requirements">
            {({ id }) => (
              <Textarea id={id} name="requirements" rows={3} defaultValue={prefill.requirements ?? ""} />
            )}
          </Field>
          <Button type="submit" loading={createPending}>
            Save search
          </Button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold">Active alerts ({searches.length})</h2>
        {searches.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">No saved searches yet.</p>
        ) : (
          <ul className="space-y-2">
            {searches.map((s) => (
              <li
                key={s.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-surface/60 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[14px] font-medium text-foreground">{formatCriteria(s.criteria)}</p>
                  <p className="text-[12px] text-muted-foreground">
                    Since {s.createdAt.toLocaleDateString()}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteAccountSavedSearchAction(s.id);
                      router.refresh();
                    })
                  }
                >
                  Stop alerts
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}