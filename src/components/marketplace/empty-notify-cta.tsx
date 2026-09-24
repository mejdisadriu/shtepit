"use client";

import { Bell } from "lucide-react";

import { openMarketplaceSaveSearch } from "@/components/marketplace/open-save-search";

export function MarketplaceEmptyNotifyCta() {
  return (
    <div className="overflow-hidden rounded-[var(--radius-xl)] border border-brand/40 bg-brand text-brand-foreground shadow-peek">
      <div className="px-6 py-8 text-center sm:px-10 sm:py-10">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-brand-foreground/15">
          <Bell className="size-6" aria-hidden />
        </div>
        <p className="font-display mt-5 text-balance text-2xl font-semibold leading-tight tracking-[-0.02em] sm:text-[1.75rem]">
          No listings match right now
        </p>
        <p className="mx-auto mt-3 max-w-md text-pretty text-[15px] leading-relaxed text-brand-foreground/90">
          Get notified by email when a property matches what you&apos;re looking for — we&apos;ll pre-fill your
          search so you don&apos;t start over.
        </p>
        <button
          type="button"
          onClick={openMarketplaceSaveSearch}
          className="brand-glow-button mt-8 inline-flex min-h-[3.25rem] w-full max-w-md items-center justify-center rounded-[var(--radius-lg)] bg-brand-foreground px-8 text-[16px] font-bold tracking-[-0.01em] text-brand transition hover:brightness-105 sm:w-auto sm:min-w-[18rem]"
        >
          Notify me when a match appears
        </button>
      </div>
    </div>
  );
}
