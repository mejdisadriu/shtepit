"use client";

import type { ReactNode } from "react";
import { toast } from "sonner";

export function notifyComingSoon() {
  toast.info("Coming soon");
}

export function ListingComingSoonButton({
  children,
  className = "",
  variant = "pill",
}: {
  children: ReactNode;
  className?: string;
  variant?: "pill" | "outline" | "link";
}) {
  const base =
    variant === "pill"
      ? "inline-flex cursor-not-allowed items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 text-[13px] font-medium text-muted-foreground opacity-55"
      : variant === "outline"
        ? "flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border bg-surface px-4 py-2.5 text-[14px] font-medium text-muted-foreground opacity-55"
        : "inline-flex cursor-not-allowed items-center gap-1.5 text-[12px] text-muted-foreground opacity-55";

  return (
    <button
      type="button"
      aria-disabled="true"
      className={`${base} ${className}`}
      onClick={() => notifyComingSoon()}
    >
      {children}
    </button>
  );
}
