"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEAL_STATUSES, DEAL_STATUS_LABELS } from "@/lib/deals/domain";
import { dealQueryString } from "@/lib/deals/list-params";
import type { DealListQuery } from "@/lib/validation/deals";

type DealsListToolbarProps = {
  orgSlug: string;
  query: DealListQuery;
  members: { userId: string; name: string }[];
  canCreate?: boolean;
};

export function DealsListToolbar({
  orgSlug,
  query,
  members,
  canCreate,
}: DealsListToolbarProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const pushQuery = useCallback(
    (patch: Partial<DealListQuery>) => {
      const next = { ...query, ...patch, page: patch.page ?? 1 };
      startTransition(() => {
        router.push(`/${orgSlug}/deals${dealQueryString(next)}`);
      });
    },
    [orgSlug, query, router],
  );

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative max-w-md flex-1">
        <Input
          defaultValue={query.q}
          placeholder="Search client, property, notes…"
          aria-label="Search deals"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              pushQuery({ q: event.currentTarget.value });
            }
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="h-9 rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
          defaultValue={query.status ?? ""}
          onChange={(e) =>
            pushQuery({ status: (e.target.value || undefined) as DealListQuery["status"] })
          }
          aria-label="Status filter"
        >
          <option value="">All statuses</option>
          {DEAL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {DEAL_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select
          className="h-9 rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
          defaultValue={query.assignedAgentId ?? ""}
          onChange={(e) => pushQuery({ assignedAgentId: e.target.value || undefined })}
          aria-label="Agent filter"
        >
          <option value="">All agents</option>
          {members.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.name}
            </option>
          ))}
        </select>
        {canCreate ? (
          <Button asChild variant="primary" size="sm">
            <Link href={`/${orgSlug}/deals/new`}>New deal</Link>
          </Button>
        ) : null}
        {pending ? (
          <span className="text-[12px] text-muted-foreground">Updating…</span>
        ) : null}
      </div>
    </div>
  );
}
