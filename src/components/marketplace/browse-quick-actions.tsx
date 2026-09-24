"use client";

import Link from "next/link";
import { Bell, Building2 } from "lucide-react";

import { openMarketplaceSaveSearch } from "@/components/marketplace/open-save-search";

export function MarketplaceBrowseQuickActions() {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <button
        type="button"
        onClick={openMarketplaceSaveSearch}
        className="flex min-w-[9.5rem] shrink-0 flex-col items-start gap-1 rounded-[var(--radius-lg)] border border-border bg-surface px-4 py-3 text-left shadow-subtle transition hover:border-border-strong hover:shadow-raised"
      >
        <Bell className="size-5 text-brand" aria-hidden />
        <span className="text-[14px] font-semibold text-foreground">Smart alerts</span>
        <span className="text-[12px] leading-snug text-muted-foreground">
          Get notified when new listings match
        </span>
      </button>

      <Link
        href="/sign-in"
        className="flex min-w-[9.5rem] shrink-0 flex-col items-start gap-1 rounded-[var(--radius-lg)] border border-border bg-surface px-4 py-3 text-left shadow-subtle transition hover:border-border-strong hover:shadow-raised"
      >
        <Building2 className="size-5 text-brand" aria-hidden />
        <span className="text-[14px] font-semibold text-foreground">For agencies</span>
        <span className="text-[12px] leading-snug text-muted-foreground">Sign in to manage listings</span>
      </Link>

      <Link
        href="/organizations/new"
        className="flex min-w-[9.5rem] shrink-0 flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border bg-muted/50 px-4 py-3 text-[13px] font-medium text-muted-foreground transition hover:border-border-strong hover:text-foreground"
      >
        List with NEXA →
      </Link>
    </div>
  );
}
