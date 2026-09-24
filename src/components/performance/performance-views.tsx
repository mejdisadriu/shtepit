"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  PERFORMANCE_PERIODS,
  performanceQueryString,
  type PerformanceQuery,
  type PerformanceRange,
} from "@/lib/performance/period";
import type { AgentPerformanceMetrics } from "@/lib/performance/types";
import { PROPERTY_STATUS_LABELS, type PropertyStatus } from "@/lib/properties/domain";

type PerformancePeriodToolbarProps = {
  orgSlug: string;
  basePath: string;
  query: PerformanceQuery;
  range: PerformanceRange;
};

export function PerformancePeriodToolbar({
  orgSlug,
  basePath,
  query,
  range,
}: PerformancePeriodToolbarProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function navigate(patch: Partial<PerformanceQuery>) {
    const next = { ...query, ...patch };
    startTransition(() => {
      router.push(`/${orgSlug}/${basePath}${performanceQueryString(next)}`);
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Period
        </p>
        <p className="text-[15px] font-medium">{range.label}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="h-9 rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
          defaultValue={query.period}
          onChange={(e) =>
            navigate({ period: e.target.value as PerformanceQuery["period"] })
          }
        >
          {PERFORMANCE_PERIODS.map((p) => (
            <option key={p} value={p}>
              {p === "week"
                ? "This week"
                : p === "month"
                  ? "This month"
                  : p === "quarter"
                    ? "This quarter"
                    : p === "all"
                      ? "All time"
                      : "Custom"}
            </option>
          ))}
        </select>
        {query.period === "custom" ? (
          <>
            <Input
              type="date"
              defaultValue={query.from ?? ""}
              className="h-9 w-36"
              onBlur={(e) => navigate({ from: e.target.value })}
            />
            <Input
              type="date"
              defaultValue={query.to ?? ""}
              className="h-9 w-36"
              onBlur={(e) => navigate({ to: e.target.value })}
            />
          </>
        ) : null}
        {pending ? (
          <span className="text-[12px] text-muted-foreground">Updating…</span>
        ) : null}
      </div>
    </div>
  );
}

export function AgentPerformanceCards({
  title,
  metrics,
  actions,
}: {
  title: string;
  metrics: AgentPerformanceMetrics;
  actions?: React.ReactNode;
}) {
  const statusPretty = Object.entries(metrics.propertiesByStatus)
    .filter(([, n]) => n > 0)
    .map(
      ([s, n]) =>
        `${PROPERTY_STATUS_LABELS[s as PropertyStatus] ?? s}: ${n}`,
    )
    .join(" · ");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-[-0.02em]">{title}</h2>
        {actions}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label="Properties registered"
          value={metrics.propertiesRegistered}
          detail={statusPretty || "—"}
        />
        <MetricCard label="Clients added" value={metrics.clientsAdded} />
        <MetricCard
          label="Clients currently assigned"
          value={metrics.clientsCurrentlyAssigned}
          detail="Snapshot, not filtered by period"
        />
        <MetricCard label="Deals closed" value={metrics.dealsClosed} />
        <MetricCard
          label="Commission generated"
          value={metrics.commissionTotal}
          detail={metrics.currencyNote}
          isCurrency
        />
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  isCurrency,
}: {
  label: string;
  value: number | string;
  detail?: string;
  isCurrency?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-[13px] font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tabular-nums tracking-[-0.02em]">
          {isCurrency ? value : value}
        </p>
        {detail ? (
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{detail}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function TeamPerformanceTable({
  orgSlug,
  query,
  rows,
}: {
  orgSlug: string;
  query: PerformanceQuery;
  rows: import("@/lib/performance/types").TeamPerformanceRow[];
}) {
  function sortLink(column: PerformanceQuery["sort"]) {
    const dir = query.sort === column && query.dir === "desc" ? "asc" : "desc";
    return `/${orgSlug}/performance/team${performanceQueryString({ ...query, sort: column, dir })}`;
  }

  return (
    <TableShell>
      <thead>
        <tr>
          <Th>Member</Th>
          <Th>
            <Link href={sortLink("properties")} className="hover:underline">
              Properties
            </Link>
          </Th>
          <Th>
            <Link href={sortLink("clientsAdded")} className="hover:underline">
              Clients added
            </Link>
          </Th>
          <Th>Assigned now</Th>
          <Th>
            <Link href={sortLink("deals")} className="hover:underline">
              Deals closed
            </Link>
          </Th>
          <Th>
            <Link href={sortLink("commission")} className="hover:underline">
              Commission
            </Link>
          </Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.userId} className="border-b border-border last:border-0">
            <Td>
              <Link
                href={`/${orgSlug}/performance/agents/${row.userId}${performanceQueryString(query)}`}
                className="font-medium hover:underline"
              >
                {row.name}
              </Link>
              <p className="text-[12px] text-muted-foreground">{row.role}</p>
            </Td>
            <Td className="tabular-nums">{row.propertiesRegistered}</Td>
            <Td className="tabular-nums">{row.clientsAdded}</Td>
            <Td className="tabular-nums">{row.clientsCurrentlyAssigned}</Td>
            <Td className="tabular-nums">{row.dealsClosed}</Td>
            <Td className="tabular-nums">{row.commissionTotal}</Td>
          </tr>
        ))}
      </tbody>
    </TableShell>
  );
}

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border">
      <table className="w-full min-w-[640px] text-left text-[13px]">{children}</table>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="bg-muted/40 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 ${className ?? ""}`}>{children}</td>;
}
