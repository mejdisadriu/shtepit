"use client";

import { useRouter } from "next/navigation";
import { LayoutGrid, List } from "lucide-react";

import { LiquidGlassSurface } from "@/components/marketplace/spatial/liquid-glass-surface";
import { CursorLightField } from "@/components/marketplace/spatial/cursor-light-field";
import {
  MARKETPLACE_RESULTS_VIEW_STORAGE_KEY,
  marketplaceQueryString,
  type MarketplaceListQuery,
} from "@/lib/validation/marketplace";

const inputClass =
  "h-9 rounded-[var(--radius-md)] border border-border bg-input px-2.5 text-[13px] text-foreground";

function viewToggleClass(active: boolean) {
  return active
    ? "border-brand bg-brand-subtle text-foreground"
    : "border-transparent text-muted-foreground hover:text-foreground";
}

export function MarketplaceResultsToolbar({
  query,
  total,
}: {
  query: MarketplaceListQuery;
  total: number;
}) {
  const router = useRouter();
  const view = query.view;

  function persistView(next: "grid" | "list") {
    sessionStorage.setItem(MARKETPLACE_RESULTS_VIEW_STORAGE_KEY, next);
    router.push(`/marketplace${marketplaceQueryString(query, { view: next, page: 1 })}`);
  }

  return (
    <CursorLightField noScale className="rounded-[var(--radius-xl)]">
      <LiquidGlassSurface
        elevated
        depth={3}
        material="frosted"
        className="spatial-toolbar flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
      >
      <p className="text-[15px] text-muted-foreground">
        <span className="font-semibold text-foreground">{total}</span> {total === 1 ? "home" : "homes"}
      </p>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <form method="get" action="/marketplace" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="q" value={query.q} />
          {query.transactionType ? (
            <input type="hidden" name="transactionType" value={query.transactionType} />
          ) : null}
          {query.propertyType ? (
            <input type="hidden" name="propertyType" value={query.propertyType} />
          ) : null}
          {query.city ? <input type="hidden" name="city" value={query.city} /> : null}
          {query.neighborhood ? (
            <input type="hidden" name="neighborhood" value={query.neighborhood} />
          ) : null}
          {query.minPrice !== undefined ? (
            <input type="hidden" name="minPrice" value={query.minPrice} />
          ) : null}
          {query.maxPrice !== undefined ? (
            <input type="hidden" name="maxPrice" value={query.maxPrice} />
          ) : null}
          {query.bedroomsMin !== undefined ? (
            <input type="hidden" name="bedroomsMin" value={query.bedroomsMin} />
          ) : null}
          {query.bathroomsMin !== undefined ? (
            <input type="hidden" name="bathroomsMin" value={query.bathroomsMin} />
          ) : null}
          {query.page > 1 ? <input type="hidden" name="page" value={query.page} /> : null}
          {view !== "grid" ? <input type="hidden" name="view" value={view} /> : null}

          <label className="sr-only" htmlFor="marketplace-results-sort">
            Sort by
          </label>
          <select
            id="marketplace-results-sort"
            name="sort"
            className={inputClass}
            defaultValue={query.sort}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          >
            <option value="relevance">Relevance</option>
            <option value="price">Price</option>
            <option value="newest">Newest</option>
          </select>

          <label className="sr-only" htmlFor="marketplace-results-dir">
            Order
          </label>
          <select
            id="marketplace-results-dir"
            name="dir"
            className={inputClass}
            defaultValue={query.dir}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </form>

        <div
          className="inline-flex rounded-[var(--radius-md)] border border-border bg-surface p-0.5"
          role="group"
          aria-label="Results view"
        >
          <button
            type="button"
            onClick={() => persistView("grid")}
            className={`inline-flex items-center gap-1.5 rounded-[calc(var(--radius-md)-2px)] border px-2.5 py-1.5 text-[13px] font-medium transition ${viewToggleClass(view === "grid")}`}
            aria-pressed={view === "grid"}
          >
            <LayoutGrid className="size-4" aria-hidden />
            Grid
          </button>
          <button
            type="button"
            onClick={() => persistView("list")}
            className={`inline-flex items-center gap-1.5 rounded-[calc(var(--radius-md)-2px)] border px-2.5 py-1.5 text-[13px] font-medium transition ${viewToggleClass(view === "list")}`}
            aria-pressed={view === "list"}
          >
            <List className="size-4" aria-hidden />
            List
          </button>
        </div>
      </div>
    </LiquidGlassSurface>
    </CursorLightField>
  );
}
