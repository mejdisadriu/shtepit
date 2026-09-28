"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";

export function OverviewStatLinkCard({
  href,
  label,
  value,
  valueLabel,
  tapHint,
}: {
  href?: string;
  label: string;
  value: number | string;
  valueLabel?: string;
  tapHint?: string;
}) {
  const inner = (
    <>
      <p className="text-[11px] font-bold tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums">
        {valueLabel ?? value}
      </p>
      {tapHint && href ? (
        <p className="mt-2 text-[12px] font-semibold text-brand">{tapHint}</p>
      ) : null}
    </>
  );

  const className = cn(
    "block rounded-[var(--radius-xl)] border border-border bg-surface px-5 pt-5 pb-5 shadow-subtle transition-all",
    href &&
      "cursor-pointer hover:border-brand/40 hover:bg-brand-subtle/30 hover:shadow-raised active:scale-[0.99]",
  );

  if (!href) {
    return <div className={className}>{inner}</div>;
  }

  return (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}
