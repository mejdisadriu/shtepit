"use client";

import { useState } from "react";
import { toast } from "sonner";

import { saveLeadRoutingAction } from "@/app/(app)/[orgSlug]/agency/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import type { LeadRoutingStrategy } from "@/lib/agency/lead-routing";

export function LeadRoutingForm({
  orgSlug,
  initial,
  members,
}: {
  orgSlug: string;
  initial: {
    enabled: boolean;
    strategy: LeadRoutingStrategy;
    fallbackAgentId: string | null;
  };
  members: { userId: string; name: string }[];
}) {
  const [busy, setBusy] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[15px]">Inbound lead routing</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          action={async (formData) => {
            setBusy(true);
            const result = await saveLeadRoutingAction(formData);
            setBusy(false);
            if (result.status === "success") toast.success(result.message);
            else toast.error(result.message);
          }}
        >
          <input type="hidden" name="orgSlug" value={orgSlug} />
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" name="enabled" defaultChecked={initial.enabled} />
            Enable automatic assignment for marketplace inquiries
          </label>
          <Field label="Strategy">
            {({ id }) => (
              <select
                id={id}
                name="strategy"
                defaultValue={initial.strategy}
                className="h-9 w-full rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
              >
                <option value="listing_agent">Listing agent first</option>
                <option value="round_robin">Round robin across team</option>
                <option value="fallback_agent">Always assign to fallback agent</option>
              </select>
            )}
          </Field>
          <Field label="Fallback agent">
            {({ id }) => (
              <select
                id={id}
                name="fallbackAgentId"
                defaultValue={initial.fallbackAgentId ?? ""}
                className="h-9 w-full rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
              >
                <option value="">None</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Button type="submit" size="sm" disabled={busy}>
            Save routing
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
