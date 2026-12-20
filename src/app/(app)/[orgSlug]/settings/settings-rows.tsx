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
    <section className={cn("glass-settings-group", className)}>
      {title ? <h2 className="glass-settings-group__title">{title}</h2> : null}
      <div className="glass-settings-inset">{children}</div>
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
      <span className="glass-icon-tile">
        <Icon aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="glass-settings-row__title">{title}</span>
        {subtitle ? <span className="glass-settings-row__subtitle">{subtitle}</span> : null}
      </span>
      {trailing ??
        (href && !disabled ? (
          <ChevronRight className="glass-settings-row__chevron" aria-hidden />
        ) : null)}
    </>
  );

  const className = cn(
    "glass-settings-row",
    disabled && "glass-settings-row--disabled",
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
  return (
    <div className={cn("glass-settings-row border-b-0 py-4", className)}>{children}</div>
  );
}
