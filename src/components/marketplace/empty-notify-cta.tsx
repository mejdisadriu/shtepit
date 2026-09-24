"use client";

import { Bell } from "lucide-react";

import { openMarketplaceSaveSearch } from "@/components/marketplace/open-save-search";

export function MarketplaceEmptyNotifyCta() {
  return (
    <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface shadow-raised">
      <div className="px-6 py-8 text-center sm:px-10 sm:py-10">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent-subtle text-accent">
          <Bell className="size-6" aria-hidden />
        </div>
        <p className="font-display mt-5 text-balance text-2xl font-bold leading-tight text-foreground sm:text-[1.75rem]">
          No listings match right now
        </p>
        <p className="mx-auto mt-3 max-w-md text-pretty text-[15px] leading-relaxed text-muted-foreground">
          Get notified by email when a property matches what you&apos;re looking for — we&apos;ll pre-fill your
          search so you don&apos;t start over.
        </p>
        <button
          type="button"
          onClick={openMarketplaceSaveSearch}
          className="accent-glow-button mt-8 inline-flex min-h-[3.25rem] w-full max-w-md items-center justify-center rounded-[var(--radius-lg)] bg-accent px-8 text-[16px] font-bold tracking-tight text-accent-foreground transition hover:bg-accent-hover sm:w-auto sm:min-w-[18rem]"
        >
          Notify me when a match appears
        </button>
      </div>
    </div>
  );
}
