"use client";

import Link from "next/link";

import { cn, formatDateTime } from "@/lib/utils";

export type OverviewHoverLine = {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
};

export type OverviewHoverAuditLine = {
  id: string;
  action: string;
  actor: string;
  at: string;
};

type OverviewStatHoverCardProps = {
  label: string;
  value: number | string;
  valueLabel?: string;
  hint?: string;
  lines?: OverviewHoverLine[];
  auditLines?: OverviewHoverAuditLine[];
  emptyMessage: string;
  auditHeading: string;
  detailsHref?: string;
  detailsLabel?: string;
};

export function OverviewStatHoverCard({
  label,
  value,
  valueLabel,
  hint,
  lines = [],
  auditLines = [],
  emptyMessage,
  auditHeading,
  detailsHref,
  detailsLabel,
}: OverviewStatHoverCardProps) {
  const hasDetail = lines.length > 0 || auditLines.length > 0;

  return (
    <div className="group relative">
      <div
        className={cn(
          "rounded-[var(--radius-xl)] border border-border bg-surface shadow-subtle transition-all duration-200",
          hasDetail &&
            "cursor-default hover:border-brand/35 hover:shadow-raised focus-within:border-brand/35 focus-within:shadow-raised",
        )}
        tabIndex={hasDetail ? 0 : undefined}
      >
        <div className="px-5 pt-5 pb-5">
          <p className="text-[11px] font-bold tracking-[0.06em] text-muted-foreground uppercase">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums">
            {valueLabel ?? value}
          </p>
          {hint ? (
            <p className="mt-1 text-[11px] font-medium text-muted-foreground">{hint}</p>
          ) : hasDetail ? (
            <p className="mt-1 text-[11px] font-medium text-brand opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              {detailsLabel ?? "Hover for details"}
            </p>
          ) : null}
        </div>
      </div>

      {hasDetail ? (
        <div
          className={cn(
            "pointer-events-none absolute left-0 right-0 top-full z-40 mt-2 translate-y-1 opacity-0 transition-all duration-200",
            "group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100",
            "group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100",
          )}
        >
          <div className="max-h-80 overflow-y-auto rounded-[var(--radius-xl)] border border-border bg-surface p-3 shadow-overlay">
            {lines.length === 0 ? (
              <p className="px-1 py-2 text-[13px] text-muted-foreground">{emptyMessage}</p>
            ) : (
              <ul className="divide-y divide-border">
                {lines.map((line) => (
                  <li key={line.id} className="py-2.5 first:pt-1 last:pb-1">
                    <p className="text-[13px] font-semibold text-foreground">{line.title}</p>
                    {line.subtitle ? (
                      <p className="text-[12px] text-muted-foreground">{line.subtitle}</p>
                    ) : null}
                    {line.meta ? (
                      <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">{line.meta}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}

            {auditLines.length > 0 ? (
              <div className="mt-3 border-t border-border pt-3">
                <p className="mb-2 px-1 text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                  {auditHeading}
                </p>
                <ul className="space-y-2">
                  {auditLines.map((row) => (
                    <li key={row.id} className="px-1">
                      <p className="text-[12px] font-medium text-foreground">{row.action}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {row.actor} · {row.at}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {detailsHref && detailsLabel ? (
              <Link
                href={detailsHref}
                className="mt-3 block rounded-[var(--radius-md)] bg-muted px-3 py-2 text-center text-[12px] font-semibold text-foreground hover:bg-brand-subtle hover:text-brand"
              >
                {detailsLabel}
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function formatOverviewAuditRow(input: {
  id: string;
  action: string;
  actorName: string | null;
  actorEmail: string | null;
  createdAt: Date;
}): OverviewHoverAuditLine {
  return {
    id: input.id,
    action: input.action,
    actor: input.actorName ?? input.actorEmail ?? "System",
    at: formatDateTime(input.createdAt),
  };
}
