"use client";

import { useState } from "react";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from "@/lib/crm/domain";
import { TRANSACTION_TYPES, TRANSACTION_LABELS } from "@/lib/properties/domain";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { marketplaceQueryString } from "@/lib/validation/marketplace";

const inputClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-input px-3 text-sm text-foreground";

function FilterFields({ query, idPrefix }: { query: MarketplaceListQuery; idPrefix: string }) {
  return (
    <>
      <input type="hidden" name="q" value={query.q} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-transaction`} className="text-[12px] font-medium text-muted-foreground">
            Transaction
          </label>
          <select
            id={`${idPrefix}-transaction`}
            name="transactionType"
            className={inputClass}
            defaultValue={query.transactionType ?? ""}
          >
            <option value="">Any</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {TRANSACTION_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-type`} className="text-[12px] font-medium text-muted-foreground">
            Property type
          </label>
          <select
            id={`${idPrefix}-type`}
            name="propertyType"
            className={inputClass}
            defaultValue={query.propertyType ?? ""}
          >
            <option value="">Any</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {PROPERTY_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-minPrice`} className="text-[12px] font-medium text-muted-foreground">
            Min price (EUR)
          </label>
          <input
            id={`${idPrefix}-minPrice`}
            name="minPrice"
            type="number"
            min={0}
            className={inputClass}
            defaultValue={query.minPrice ?? ""}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-maxPrice`} className="text-[12px] font-medium text-muted-foreground">
            Max price (EUR)
          </label>
          <input
            id={`${idPrefix}-maxPrice`}
            name="maxPrice"
            type="number"
            min={0}
            className={inputClass}
            defaultValue={query.maxPrice ?? ""}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-beds`} className="text-[12px] font-medium text-muted-foreground">
            Min bedrooms
          </label>
          <input
            id={`${idPrefix}-beds`}
            name="bedroomsMin"
            type="number"
            min={0}
            className={inputClass}
            defaultValue={query.bedroomsMin ?? ""}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-baths`} className="text-[12px] font-medium text-muted-foreground">
            Min bathrooms
          </label>
          <input
            id={`${idPrefix}-baths`}
            name="bathroomsMin"
            type="number"
            min={0}
            step="0.5"
            className={inputClass}
            defaultValue={query.bathroomsMin ?? ""}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${idPrefix}-city`} className="text-[12px] font-medium text-muted-foreground">
          City or area
        </label>
        <input
          id={`${idPrefix}-city`}
          name="city"
          className={inputClass}
          defaultValue={query.city ?? ""}
          placeholder="e.g. Pristina"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-sort`} className="text-[12px] font-medium text-muted-foreground">
            Sort by
          </label>
          <select id={`${idPrefix}-sort`} name="sort" className={inputClass} defaultValue={query.sort}>
            <option value="relevance">Relevance</option>
            <option value="price">Price</option>
            <option value="newest">Newest</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-dir`} className="text-[12px] font-medium text-muted-foreground">
            Order
          </label>
          <select id={`${idPrefix}-dir`} name="dir" className={inputClass} defaultValue={query.dir}>
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>
    </>
  );
}

function chipClass(active: boolean) {
  return active
    ? "border-brand bg-brand-subtle text-foreground"
    : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground";
}

function ActiveFilterChips({ query }: { query: MarketplaceListQuery }) {
  const chips: { label: string; href: string }[] = [];

  if (query.propertyType) {
    chips.push({
      label: PROPERTY_TYPE_LABELS[query.propertyType],
      href: `/marketplace${marketplaceQueryString(query, { propertyType: undefined, page: 1 })}`,
    });
  }
  if (query.minPrice !== undefined) {
    chips.push({
      label: `Min €${query.minPrice.toLocaleString()}`,
      href: `/marketplace${marketplaceQueryString(query, { minPrice: undefined, page: 1 })}`,
    });
  }
  if (query.maxPrice !== undefined) {
    chips.push({
      label: `Max €${query.maxPrice.toLocaleString()}`,
      href: `/marketplace${marketplaceQueryString(query, { maxPrice: undefined, page: 1 })}`,
    });
  }
  if (query.bedroomsMin !== undefined) {
    chips.push({
      label: `${query.bedroomsMin}+ beds`,
      href: `/marketplace${marketplaceQueryString(query, { bedroomsMin: undefined, page: 1 })}`,
    });
  }
  if (query.bathroomsMin !== undefined) {
    chips.push({
      label: `${query.bathroomsMin}+ baths`,
      href: `/marketplace${marketplaceQueryString(query, { bathroomsMin: undefined, page: 1 })}`,
    });
  }
  if (query.city) {
    chips.push({
      label: query.city,
      href: `/marketplace${marketplaceQueryString(query, { city: undefined, page: 1 })}`,
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <Link
          key={c.label}
          href={c.href}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-[12px] text-foreground"
        >
          {c.label}
          <X className="size-3.5 opacity-60" aria-hidden />
          <span className="sr-only">Remove filter</span>
        </Link>
      ))}
      <Link href="/marketplace" className="text-[12px] font-medium text-brand hover:underline">
        Clear all
      </Link>
    </div>
  );
}

export function MarketplaceBrowseFilters({ query }: { query: MarketplaceListQuery }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {TRANSACTION_TYPES.map((t) => {
          const active = query.transactionType === t;
          const href = active
            ? `/marketplace${marketplaceQueryString(query, { transactionType: undefined, page: 1 })}`
            : `/marketplace${marketplaceQueryString(query, { transactionType: t, page: 1 })}`;
          return (
            <Link
              key={t}
              href={href}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition ${chipClass(active)}`}
            >
              {TRANSACTION_LABELS[t]}
            </Link>
          );
        })}

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button
              type="button"
              className="ml-auto flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-foreground"
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              Filters &amp; sort
            </button>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
            <DialogTitle className="font-display text-xl">Refine search</DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground">
              Adjust filters and apply — results update instantly.
            </DialogDescription>
            <form method="get" className="mt-4 space-y-4" onSubmit={() => setOpen(false)}>
              <FilterFields query={query} idPrefix="filters" />
              <button
                type="submit"
                className="h-11 w-full rounded-[var(--radius-md)] bg-brand text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
              >
                Show listings
              </button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <ActiveFilterChips query={query} />
    </div>
  );
}
