"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";

import { ReactiveField } from "@/components/marketplace/spatial/reactive-field";
import { KosovoCitySelect } from "@/components/geo/kosovo-city-select";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import {
  SearchControlMachine,
  useSearchControlMachine,
} from "@/components/marketplace/spatial/search-control-machine";
import { LiquidGlassSurface } from "@/components/marketplace/spatial/liquid-glass-surface";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from "@/lib/crm/domain";
import {
  AMENITIES,
  AMENITY_LABELS,
  TRANSACTION_TYPES,
  TRANSACTION_LABELS,
} from "@/lib/properties/domain";
import { MarketplaceSearchHiddenFields } from "@/components/marketplace/marketplace-search-hidden-fields";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { marketplaceQueryString } from "@/lib/validation/marketplace";

const inputClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-input px-3 text-sm text-foreground";

const inputInnerClass =
  "h-10 w-full border-0 bg-transparent px-3 text-sm text-foreground focus:outline-none";

function InstrumentField({
  controlId,
  accent,
  label,
  children,
}: {
  controlId: string;
  accent: "price" | "bedrooms" | "location" | "propertyType";
  label: string;
  children: ReactNode;
}) {
  const { isDimmed } = useSearchControlMachine();
  return (
    <div className="space-y-1.5">
      <span className="spatial-type-label">{label}</span>
      <ReactiveField
        controlId={controlId}
        accent={accent}
        variant="machine"
        dimmed={isDimmed(controlId)}
        className="rounded-[var(--radius-md)]"
      >
        {children}
      </ReactiveField>
    </div>
  );
}

function SpatialNumberField({
  accent,
  controlId,
  id,
  name,
  label,
  defaultValue,
  min,
  step,
}: {
  accent: "price" | "bedrooms";
  controlId: string;
  id: string;
  name: string;
  label: string;
  defaultValue?: string | number;
  min?: number;
  step?: number;
}) {
  return (
    <InstrumentField controlId={controlId} accent={accent} label={label}>
      <input
        id={id}
        name={name}
        type="number"
        min={min}
        step={step}
        className={inputInnerClass}
        defaultValue={defaultValue ?? ""}
      />
    </InstrumentField>
  );
}

function SpatialCityField({
  controlId,
  id,
  name,
  label,
  defaultValue,
  anyOptionLabel,
}: {
  controlId: string;
  id: string;
  name: string;
  label: string;
  defaultValue?: string;
  anyOptionLabel: string;
}) {
  return (
    <InstrumentField controlId={controlId} accent="location" label={label}>
      <KosovoCitySelect
        id={id}
        name={name}
        defaultValue={defaultValue}
        anyOptionLabel={anyOptionLabel}
        className="h-10 w-full border-0 bg-transparent px-3 text-sm text-foreground focus:outline-none"
      />
    </InstrumentField>
  );
}

function FilterFields({ query, idPrefix }: { query: MarketplaceListQuery; idPrefix: string }) {
  const { t } = useMarketplaceLocale();
  return (
    <>
      <input type="hidden" name="q" value={query.q} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-transaction`} className="text-[12px] font-medium text-muted-foreground">
            {t.filters.transaction}
          </label>
          <select
            id={`${idPrefix}-transaction`}
            name="transactionType"
            className={inputClass}
            defaultValue={query.transactionType ?? ""}
          >
            <option value="">{t.filters.any}</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {TRANSACTION_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-type`} className="text-[12px] font-medium text-muted-foreground">
            {t.filters.propertyType}
          </label>
          <select
            id={`${idPrefix}-type`}
            name="propertyType"
            className={inputClass}
            defaultValue={query.propertyType ?? ""}
          >
            <option value="">{t.filters.any}</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {PROPERTY_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SpatialNumberField
          accent="price"
          controlId="minPrice"
          id={`${idPrefix}-minPrice`}
          name="minPrice"
          label={t.filters.minPrice}
          min={0}
          defaultValue={query.minPrice ?? ""}
        />
        <SpatialNumberField
          accent="price"
          controlId="maxPrice"
          id={`${idPrefix}-maxPrice`}
          name="maxPrice"
          label={t.filters.maxPrice}
          min={0}
          defaultValue={query.maxPrice ?? ""}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SpatialNumberField
          accent="bedrooms"
          controlId="bedrooms"
          id={`${idPrefix}-beds`}
          name="bedroomsMin"
          label={t.filters.minBedrooms}
          min={0}
          defaultValue={query.bedroomsMin ?? ""}
        />
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-baths`} className="text-[12px] font-medium text-muted-foreground">
            {t.filters.minBathrooms}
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
      <SpatialCityField
        controlId="city"
        id={`${idPrefix}-city`}
        name="city"
        label={t.filters.city}
        defaultValue={query.city ?? ""}
        anyOptionLabel={t.filters.any}
      />
      <div className="space-y-1.5">
        <label htmlFor={`${idPrefix}-neighborhood`} className="text-[12px] font-medium text-muted-foreground">
          Neighborhood
        </label>
        <input
          id={`${idPrefix}-neighborhood`}
          name="neighborhood"
          type="text"
          maxLength={80}
          className={inputClass}
          defaultValue={query.neighborhood ?? ""}
          placeholder="Optional"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SpatialNumberField
          accent="bedrooms"
          controlId="minSizeSqm"
          id={`${idPrefix}-minSizeSqm`}
          name="minSizeSqm"
          label="Min m²"
          min={0}
          defaultValue={query.minSizeSqm ?? ""}
        />
        <SpatialNumberField
          accent="bedrooms"
          controlId="maxSizeSqm"
          id={`${idPrefix}-maxSizeSqm`}
          name="maxSizeSqm"
          label="Max m²"
          min={0}
          defaultValue={query.maxSizeSqm ?? ""}
        />
      </div>
      <div className="space-y-1.5">
        <span className="text-[12px] font-medium text-muted-foreground">Furnishing</span>
        <select
          id={`${idPrefix}-furnished`}
          name="furnished"
          className={inputClass}
          defaultValue={
            query.furnished === true ? "true" : query.furnished === false ? "false" : "any"
          }
        >
          <option value="any">{t.filters.any}</option>
          <option value="true">Furnished</option>
          <option value="false">Unfurnished</option>
        </select>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-[12px] font-medium text-muted-foreground">Amenities</legend>
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map((amenity) => {
            const checked = query.amenities?.includes(amenity) ?? false;
            return (
              <label
                key={amenity}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-[12px] font-medium"
              >
                <input
                  type="checkbox"
                  name="amenities"
                  value={amenity}
                  defaultChecked={checked}
                  className="size-3.5 rounded border-border"
                />
                {AMENITY_LABELS[amenity]}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-sort`} className="text-[12px] font-medium text-muted-foreground">
            Sort by
          </label>
          <select id={`${idPrefix}-sort`} name="sort" className={inputClass} defaultValue={query.sort}>
            <option value="relevance">Relevance</option>
            <option value="price">Price</option>
            <option value="newest">Newest</option>
            <option value="pricePerSqm">Price / m²</option>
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
  const { t } = useMarketplaceLocale();
  const chips: { label: string; href: string }[] = [];

  if (query.propertyType) {
    chips.push({
      label: PROPERTY_TYPE_LABELS[query.propertyType],
      href: `/${marketplaceQueryString(query, { propertyType: undefined, page: 1 })}`,
    });
  }
  if (query.minPrice !== undefined) {
    chips.push({
      label: `Min €${query.minPrice.toLocaleString()}`,
      href: `/${marketplaceQueryString(query, { minPrice: undefined, page: 1 })}`,
    });
  }
  if (query.maxPrice !== undefined) {
    chips.push({
      label: `Max €${query.maxPrice.toLocaleString()}`,
      href: `/${marketplaceQueryString(query, { maxPrice: undefined, page: 1 })}`,
    });
  }
  if (query.bedroomsMin !== undefined) {
    chips.push({
      label: `${query.bedroomsMin}+ beds`,
      href: `/${marketplaceQueryString(query, { bedroomsMin: undefined, page: 1 })}`,
    });
  }
  if (query.bathroomsMin !== undefined) {
    chips.push({
      label: `${query.bathroomsMin}+ baths`,
      href: `/${marketplaceQueryString(query, { bathroomsMin: undefined, page: 1 })}`,
    });
  }
  if (query.city) {
    chips.push({
      label: query.city,
      href: `/${marketplaceQueryString(query, { city: undefined, page: 1 })}`,
    });
  }
  if (query.neighborhood) {
    chips.push({
      label: query.neighborhood,
      href: `/${marketplaceQueryString(query, { neighborhood: undefined, page: 1 })}`,
    });
  }
  if (query.minSizeSqm !== undefined) {
    chips.push({
      label: `Min ${query.minSizeSqm} m²`,
      href: `/${marketplaceQueryString(query, { minSizeSqm: undefined, page: 1 })}`,
    });
  }
  if (query.maxSizeSqm !== undefined) {
    chips.push({
      label: `Max ${query.maxSizeSqm} m²`,
      href: `/${marketplaceQueryString(query, { maxSizeSqm: undefined, page: 1 })}`,
    });
  }
  if (query.furnished === true) {
    chips.push({
      label: "Furnished",
      href: `/${marketplaceQueryString(query, { furnished: undefined, page: 1 })}`,
    });
  }
  if (query.furnished === false) {
    chips.push({
      label: "Unfurnished",
      href: `/${marketplaceQueryString(query, { furnished: undefined, page: 1 })}`,
    });
  }
  if (query.amenities?.length) {
    for (const amenity of query.amenities) {
      const next = query.amenities.filter((a) => a !== amenity);
      chips.push({
        label: AMENITY_LABELS[amenity],
        href: `/${marketplaceQueryString(query, { amenities: next.length ? next : undefined, page: 1 })}`,
      });
    }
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
      <Link href="/" className="text-[12px] font-medium text-brand hover:underline">
        {t.filters.clearAll}
      </Link>
    </div>
  );
}

export function MarketplaceBrowseFilters({ query }: { query: MarketplaceListQuery }) {
  const [open, setOpen] = useState(false);
  const { t } = useMarketplaceLocale();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {TRANSACTION_TYPES.map((t) => {
          const active = query.transactionType === t;
          const href = active
            ? `/${marketplaceQueryString(query, { transactionType: undefined, page: 1 })}`
            : `/${marketplaceQueryString(query, { transactionType: t, page: 1 })}`;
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
          <DialogContent className="max-h-[90dvh] overflow-y-auto border-border/60 bg-surface/95 backdrop-blur-xl sm:max-w-lg">
            <DialogTitle className="font-display text-xl">{t.filters.refine}</DialogTitle>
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

      <SearchControlMachine label="Filter instruments" className="mt-1">
        <LiquidGlassSurface material="frosted" depth={2} className="filter-instrument-rail p-3 sm:p-4">
            <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MarketplaceSearchHiddenFields
              query={query}
              omit={["minPrice", "maxPrice", "bedroomsMin", "city", "transactionType", "propertyType"]}
            />
            <SpatialNumberField
              accent="price"
              controlId="minPrice"
              id="rail-minPrice"
              name="minPrice"
              label={t.filters.minPrice.replace(" (EUR)", "")}
              min={0}
              defaultValue={query.minPrice ?? ""}
            />
            <SpatialNumberField
              accent="price"
              controlId="maxPrice"
              id="rail-maxPrice"
              name="maxPrice"
              label={t.filters.maxPrice.replace(" (EUR)", "")}
              min={0}
              defaultValue={query.maxPrice ?? ""}
            />
            <SpatialNumberField
              accent="bedrooms"
              controlId="bedrooms"
              id="rail-beds"
              name="bedroomsMin"
              label="Bedrooms"
              min={0}
              defaultValue={query.bedroomsMin ?? ""}
            />
            <SpatialCityField
              controlId="city"
              id="rail-city"
              name="city"
              label={t.filters.city}
              defaultValue={query.city ?? ""}
              anyOptionLabel={t.filters.any}
            />
            <div className="sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                className="magnetic-control brand-glow-button h-10 w-full rounded-full text-[13px] font-semibold sm:w-auto sm:px-6"
              >
                Apply instruments
              </button>
            </div>
          </form>
        </LiquidGlassSurface>
      </SearchControlMachine>
    </div>
  );
}
