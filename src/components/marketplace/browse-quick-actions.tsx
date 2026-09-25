"use client";

import Link from "next/link";
import { Bell, Building2 } from "lucide-react";

import { CursorLightField } from "@/components/marketplace/spatial/cursor-light-field";
import { openMarketplaceSaveSearch } from "@/components/marketplace/open-save-search";

export function MarketplaceBrowseQuickActions() {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <CursorLightField
        as="button"
        type="button"
        className="spatial-quick-card flex min-w-[9.5rem] shrink-0 flex-col items-start gap-1 px-4 py-3 text-left"
        onClick={openMarketplaceSaveSearch}
      >
        <Bell className="size-5 text-brand" aria-hidden />
        <span className="text-[14px] font-semibold text-foreground">Smart alerts</span>
        <span className="text-[12px] leading-snug text-muted-foreground">
          Get notified when new listings match
        </span>
      </CursorLightField>

      <CursorLightField
        as={Link}
        href="/sign-in"
        className="spatial-quick-card flex min-w-[9.5rem] shrink-0 flex-col items-start gap-1 px-4 py-3 text-left"
      >
        <Building2 className="size-5 text-brand" aria-hidden />
        <span className="text-[14px] font-semibold text-foreground">For agencies</span>
        <span className="text-[12px] leading-snug text-muted-foreground">Sign in to manage listings</span>
      </CursorLightField>

      <Link
        href="/organizations/new"
        className="flex min-w-[9.5rem] shrink-0 flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border bg-muted/50 px-4 py-3 text-[13px] font-medium text-muted-foreground transition hover:border-border-strong hover:text-foreground"
      >
        List with NEXA →
      </Link>
    </div>
  );
}
