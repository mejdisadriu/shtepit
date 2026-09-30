"use client";

import { useRouter } from "next/navigation";
import { ArrowDownUp, LayoutGrid, List, Map } from "lucide-react";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { sortedKosovoCitiesForPicker } from "@/lib/geo/kosovo-cities";
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from "@/lib/crm/domain";
import { TRANSACTION_TYPES, TRANSACTION_LABELS } from "@/lib/properties/domain";
import {
  MARKETPLACE_RESULTS_VIEW_STORAGE_KEY,
  marketplaceQueryString,
  type MarketplaceListQuery,
} from "@/lib/validation/marketplace";
import { cn } from "@/lib/utils";

const inputClass =
  "h-9 min-w-0 rounded-[var(--radius-md)] border border-border bg-input px-2.5 text-[13px] font-medium text-foreground";

function viewToggleClass(active: boolean) {
  return active
    ? "border-brand bg-brand-subtle text-foreground"
    : "border-transparent text-muted-foreground hover:text-foreground";
}

export function BrowseListingsToolbar({ query }: { query: MarketplaceListQuery }) {
  const router = useRouter();
  const { t } = useMarketplaceLocale();
  const view = query.view;

  function setView(next: "grid" | "list" | "map") {
    sessionStorage.setItem(MARKETPLACE_RESULTS_VIEW_STORAGE_KEY, next);
    router.push(`/${marketplaceQueryString(query, { view: next, page: 1 })}#listings`);
  }

  return (
    <div className="shtepit-browse-toolbar flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
      <form
        method="get"
        action="/#listings"
        className="shtepit-browse-sort flex min-w-0 flex-1 flex-wrap items-center gap-2"
      >
        {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
        {query.neighborhood ? (
          <input type="hidden" name="neighborhood" value={query.neighborhood} />
        ) : null}
        {query.minPrice !== undefined ? <input type="hidden" name="minPrice" value={query.minPrice} /> : null}
        {query.maxPrice !== undefined ? <input type="hidden" name="maxPrice" value={query.maxPrice} /> : null}
        {query.bedroomsMin !== undefined ? (
          <input type="hidden" name="bedroomsMin" value={query.bedroomsMin} />
        ) : null}
        {query.bathroomsMin !== undefined ? (
          <input type="hidden" name="bathroomsMin" value={query.bathroomsMin} />
        ) : null}

        <label className="sr-only" htmlFor="browse-listings-city">
          City
        </label>
        <select
          id="browse-listings-city"
          name="city"
          className={inputClass}
          defaultValue={query.city ?? ""}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="">All cities</option>
          {sortedKosovoCitiesForPicker().map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="browse-listings-transaction">
          {t.browse.filterAll}
        </label>
        <select
          id="browse-listings-transaction"
          name="transactionType"
          className={inputClass}
          defaultValue={query.transactionType ?? ""}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="">{t.browse.filterAll}</option>
          {TRANSACTION_TYPES.map((tx) => (
            <option key={tx} value={tx}>
              {TRANSACTION_LABELS[tx]}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="browse-listings-property-type">
          Property type
        </label>
        <select
          id="browse-listings-property-type"
          name="propertyType"
          className={inputClass}
          defaultValue={query.propertyType ?? ""}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="">All types</option>
          {PROPERTY_TYPES.map((type) => (
            <option key={type} value={type}>
              {PROPERTY_TYPE_LABELS[type]}
            </option>
          ))}
        </select>

        {query.centerLat !== undefined ? (
          <input type="hidden" name="centerLat" value={query.centerLat} />
        ) : null}
        {query.centerLng !== undefined ? (
          <input type="hidden" name="centerLng" value={query.centerLng} />
        ) : null}
        {query.radiusKm !== undefined ? (
          <input type="hidden" name="radiusKm" value={query.radiusKm} />
        ) : null}
        {view !== "grid" ? <input type="hidden" name="view" value={view} /> : null}

        <span className="shtepit-browse-sort__label inline-flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
          <ArrowDownUp className="size-4 text-muted-foreground" aria-hidden />
          {t.browse.sortLabel}
        </span>

        <label className="sr-only" htmlFor="browse-listings-sort">
          {t.browse.sortLabel}
        </label>
        <select
          id="browse-listings-sort"
          name="sort"
          className={inputClass}
          defaultValue={query.sort}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="relevance">{t.browse.sortRelevance}</option>
          <option value="price">{t.browse.sortPrice}</option>
          <option value="newest">{t.browse.sortNewest}</option>
        </select>

        <label className="sr-only" htmlFor="browse-listings-dir">
          {t.browse.sortDirection}
        </label>
        <select
          id="browse-listings-dir"
          name="dir"
          className={inputClass}
          defaultValue={query.dir}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="desc">{t.browse.sortDesc}</option>
          <option value="asc">{t.browse.sortAsc}</option>
        </select>
      </form>

      <div
        className="shtepit-browse-view inline-flex shrink-0 rounded-[var(--radius-md)] border border-border bg-surface p-0.5"
        role="group"
        aria-label={t.browse.viewLabel}
      >
        <button
          type="button"
          onClick={() => setView("grid")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[calc(var(--radius-md)-2px)] border px-3 py-2 text-[13px] font-semibold transition",
            viewToggleClass(view === "grid"),
          )}
          aria-pressed={view === "grid"}
        >
          <LayoutGrid className="size-4" aria-hidden />
          {t.browse.viewGrid}
        </button>
        <button
          type="button"
          onClick={() => setView("list")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[calc(var(--radius-md)-2px)] border px-3 py-2 text-[13px] font-semibold transition",
            viewToggleClass(view === "list"),
          )}
          aria-pressed={view === "list"}
        >
          <List className="size-4" aria-hidden />
          {t.browse.viewList}
        </button>
        <button
          type="button"
          onClick={() => setView("map")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[calc(var(--radius-md)-2px)] border px-3 py-2 text-[13px] font-semibold transition",
            viewToggleClass(view === "map"),
          )}
          aria-pressed={view === "map"}
        >
          <Map className="size-4" aria-hidden />
          {t.browse.viewMap}
        </button>
      </div>
    </div>
  );
}
