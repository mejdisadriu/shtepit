"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

import { SaveMarketplaceSearchForm } from "@/components/marketplace/save-search-form";
import {
  MARKETPLACE_OPEN_SAVE_SEARCH_EVENT,
  MARKETPLACE_SAVE_SEARCH_SECTION_ID,
} from "@/components/marketplace/open-save-search";
import type { SavedSearchCriteria } from "@/lib/marketplace/saved-search-criteria";

export function MarketplaceSaveSearchSection({
  prefill,
  prefillKey,
}: {
  prefill: Partial<SavedSearchCriteria>;
  prefillKey: string;
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(false);

  useEffect(() => {
    function onOpenRequest() {
      setOpen(true);
      setHighlight(true);
      window.setTimeout(() => setHighlight(false), 2200);
    }

    if (typeof window !== "undefined" && window.location.hash === `#${MARKETPLACE_SAVE_SEARCH_SECTION_ID}`) {
      onOpenRequest();
    }

    window.addEventListener(MARKETPLACE_OPEN_SAVE_SEARCH_EVENT, onOpenRequest);
    return () => window.removeEventListener(MARKETPLACE_OPEN_SAVE_SEARCH_EVENT, onOpenRequest);
  }, []);

  const formVisible = open ? true : false;

  return (
    <section
      id={MARKETPLACE_SAVE_SEARCH_SECTION_ID}
      tabIndex={-1}
      className={`scroll-mt-24 rounded-[var(--radius-xl)] border bg-surface-raised p-5 outline-none transition-shadow sm:p-8 ${
        highlight ? "border-brand ring-2 ring-brand/35 shadow-raised" : "border-border"
      }`}
    >
      <button
        type="button"
        className="flex w-full items-start justify-between gap-4 text-left lg:pointer-events-none"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open || undefined}
        aria-controls="marketplace-save-search-form"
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
      <div
        id="marketplace-save-search-form"
        className={`mt-6 ${formVisible ? "block" : "hidden lg:block"}`}
      >
        <SaveMarketplaceSearchForm
          key={prefillKey}
          prefill={prefill}
          variant="marketplace"
        />
      </div>
    </section>
  );
}
