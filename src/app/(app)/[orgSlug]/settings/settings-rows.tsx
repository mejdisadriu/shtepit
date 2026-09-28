"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

export function SettingsGroup({
  title,
  children,
  className,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-2", className)}>
      {title ? (
        <h2 className="px-4 text-[13px] font-medium text-muted-foreground">{title}</h2>
      ) : null}
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface shadow-subtle">
        {children}
      </div>
    </section>
  );
}

export function SettingsRow({
  href,
  icon: Icon,
  title,
  subtitle,
  trailing,
  onClick,
  disabled,
}: {
  href?: string;
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const inner = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-brand-subtle text-brand">
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[15px] font-medium text-foreground">{title}</span>
        {subtitle ? (
          <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{subtitle}</span>
        ) : null}
      </span>
      {trailing ?? (
        href && !disabled ? (
          <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
        ) : null
      )}
    </>
  );

  const className = cn(
    "flex w-full items-center gap-3 px-4 py-3.5 transition-colors",
    "border-b border-border last:border-b-0",
    disabled
      ? "cursor-default opacity-60"
      : href
        ? "hover:bg-muted/60 active:bg-muted"
        : onClick
          ? "hover:bg-muted/60 active:bg-muted"
          : "",
  );

  if (disabled || (!href && !onClick)) {
    return <div className={className}>{inner}</div>;
  }

  if (href) {
    return (
      <Link href={href} className={className}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" className={className} onClick={onClick}>
      {inner}
    </button>
  );
}

export function SettingsInset({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("border-b border-border px-4 py-4 last:border-b-0", className)}>{children}</div>;
}
