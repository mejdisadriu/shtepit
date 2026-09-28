"use client";

import { useState } from "react";
import { toast } from "sonner";

import { saveCommissionSplitsAction } from "@/app/(app)/[orgSlug]/agency/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { CommissionSplitView } from "@/lib/agency/commission-splits";

export function CommissionSplitsSection({
  orgSlug,
  dealId,
  splits,
  members,
  canEdit,
}: {
  orgSlug: string;
  dealId: string;
  splits: CommissionSplitView[];
  members: { userId: string; name: string }[];
  canEdit: boolean;
}) {
  const [rows, setRows] = useState(
    splits.length > 0
      ? splits
      : [
          {
            id: "new-0",
            userId: members[0]?.userId ?? "",
            userName: members[0]?.name ?? null,
            roleLabel: "Listing agent",
            splitPercent: "100",
            splitAmount: null,
            payoutStatus: "pending" as const,
          },
        ],
  );
  const [busy, setBusy] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[15px]">Commission splits</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {rows.map((row, index) => (
          <div key={row.id} className="grid gap-2 sm:grid-cols-3">
            <Field label="Agent">
              {({ id }) => (
                <select
                  id={id}
                  disabled={!canEdit}
                  className="h-9 w-full rounded-[var(--radius-md)] border border-border bg-background px-2 text-[13px]"
                  value={row.userId}
                  onChange={(e) => {
                    const next = [...rows];
                    next[index] = {
                      ...row,
                      userId: e.target.value,
                      userName: members.find((m) => m.userId === e.target.value)?.name ?? null,
                    };
                    setRows(next);
                  }}
                >
                  {members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Role">
              {({ id }) => (
                <Input
                  id={id}
                  disabled={!canEdit}
                  value={row.roleLabel}
                  onChange={(e) => {
                    const next = [...rows];
                    next[index] = { ...row, roleLabel: e.target.value };
                    setRows(next);
                  }}
                />
              )}
            </Field>
            <Field label="Percent">
              {({ id }) => (
                <Input
                  id={id}
                  disabled={!canEdit}
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={row.splitPercent}
                  onChange={(e) => {
                    const next = [...rows];
                    next[index] = { ...row, splitPercent: e.target.value };
                    setRows(next);
                  }}
                />
              )}
            </Field>
          </div>
        ))}
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setRows([
                  ...rows,
                  {
                    id: `new-${rows.length}`,
                    userId: members[0]?.userId ?? "",
                    userName: members[0]?.name ?? null,
                    roleLabel: "Agent",
                    splitPercent: "0",
                    splitAmount: null,
                    payoutStatus: "pending",
                  },
                ])
              }
            >
              Add split
            </Button>
            <Button
              size="sm"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const fd = new FormData();
                fd.set("orgSlug", orgSlug);
                fd.set("dealId", dealId);
                fd.set(
                  "splitsJson",
                  JSON.stringify(
                    rows.map((r) => ({
                      userId: r.userId,
                      roleLabel: r.roleLabel,
                      splitPercent: Number(r.splitPercent),
                    })),
                  ),
                );
                const result = await saveCommissionSplitsAction(fd);
                setBusy(false);
                if (result.status === "success") toast.success(result.message);
                else toast.error(result.message);
              }}
            >
              Save splits
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
