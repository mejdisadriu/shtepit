"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { SaveMarketplaceSearchForm } from "@/components/marketplace/save-search-form";
import type { SavedSearchCriteria } from "@/lib/marketplace/saved-search-criteria";

export function MarketplaceSaveSearchSection({
  prefill,
}: {
  prefill: Partial<SavedSearchCriteria>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-[var(--radius-xl)] border border-border bg-surface-raised p-5 sm:p-8">
      <button
        type="button"
        className="flex w-full items-start justify-between gap-4 text-left lg:pointer-events-none"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <div>
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
            Get new listings by email
          </h2>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
            No account needed. We&apos;ll send a confirmation link first — alerts only start after you confirm.
            Unsubscribe anytime.
          </p>
        </div>
        <ChevronDown
          className={`mt-1 size-5 shrink-0 text-muted-foreground transition lg:hidden ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      <div className={`mt-6 ${open ? "block" : "hidden lg:block"}`}>
        <SaveMarketplaceSearchForm prefill={prefill} variant="marketplace" />
      </div>
    </section>
  );
}
