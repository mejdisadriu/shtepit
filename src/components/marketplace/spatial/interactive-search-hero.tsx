"use client";

import type { ReactNode } from "react";

import {
  SearchControlMachine,
  useSearchControlMachine,
} from "@/components/marketplace/spatial/search-control-machine";
import { ReactiveField } from "@/components/marketplace/spatial/reactive-field";
import { LiquidGlassSurface } from "@/components/marketplace/spatial/liquid-glass-surface";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  type PropertyType,
} from "@/lib/crm/domain";
import { MapPin, Home, Search } from "lucide-react";
import { MagneticButton } from "@/components/marketplace/spatial/magnetic-button";

const HERO_PROPERTY_TYPES: PropertyType[] = [
  "apartment",
  "house",
  "villa",
  "townhouse",
  "studio",
  "land",
];

function HeroMachineField({
  controlId,
  accent,
  children,
  className = "",
}: {
  controlId: string;
  accent: "location" | "propertyType";
  children: ReactNode;
  className?: string;
}) {
  const { isDimmed } = useSearchControlMachine();
  return (
    <ReactiveField
      controlId={controlId}
      accent={accent}
      variant="machine"
      dimmed={isDimmed(controlId)}
      className={className}
    >
      {children}
    </ReactiveField>
  );
}

export function InteractiveSearchHero({
  query,
  trustLine,
}: {
  query: MarketplaceListQuery;
  trustLine: string;
}) {
  return (
    <section className="spatial-hero relative overflow-hidden">
      <div className="spatial-hero__ambient" aria-hidden />
      <div className="spatial-hero__grid" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="spatial-type-label text-brand">Shtepit.com</p>
          <h1 className="spatial-hero__title font-display mt-4 text-balance text-[2.35rem] leading-[1.05] tracking-[-0.04em] text-foreground sm:text-[3.25rem]">
            Where do you want to live?
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-[16px] leading-relaxed text-muted-foreground">
            A calm, intelligent search across homes for sale and rent — designed to feel unlike any
            marketplace you&apos;ve used before.
          </p>
        </div>

        <form method="get" action="/marketplace" className="mx-auto mt-10 max-w-4xl">
          {query.transactionType ? (
            <input type="hidden" name="transactionType" value={query.transactionType} />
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
          {query.city ? <input type="hidden" name="city" value={query.city} /> : null}

          <SearchControlMachine label="Hero search">
            <LiquidGlassSurface
              material="clear"
              elevated
              depth={4}
              className="interactive-search-module p-2 sm:p-3"
            >
              <p className="relative z-[1] mb-3 px-2 text-[13px] font-medium text-muted-foreground sm:px-3">
                Intelligent search
              </p>
              <div className="relative z-[1] grid gap-2 sm:grid-cols-[1.4fr_1fr_auto] sm:items-stretch">
                <HeroMachineField
                  controlId="location"
                  accent="location"
                  className="min-h-[3.5rem] rounded-[var(--radius-lg)]"
                >
                  <label className="flex h-full items-center gap-3 px-3 sm:px-4">
                    <MapPin className="size-5 shrink-0 text-[var(--accent-field-location)]" aria-hidden />
                    <span className="flex min-w-0 flex-1 flex-col text-left">
                      <span className="spatial-type-label">Location</span>
                      <input
                        id="marketplace-hero-q"
                        name="q"
                        defaultValue={query.q}
                        placeholder="City, neighborhood, keywords"
                        className="min-w-0 border-0 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                      />
                    </span>
                  </label>
                </HeroMachineField>

                <HeroMachineField
                  controlId="propertyType"
                  accent="propertyType"
                  className="min-h-[3.5rem] rounded-[var(--radius-lg)]"
                >
                  <label className="flex h-full items-center gap-3 px-3 sm:px-4">
                    <Home className="size-5 shrink-0 text-[var(--accent-field-type)]" aria-hidden />
                    <span className="flex min-w-0 flex-1 flex-col text-left">
                      <span className="spatial-type-label">Property type</span>
                      <select
                        id="marketplace-hero-type"
                        name="propertyType"
                        defaultValue={query.propertyType ?? ""}
                        className="min-w-0 border-0 bg-transparent text-[15px] text-foreground focus:outline-none"
                      >
                        <option value="">All types</option>
                        {HERO_PROPERTY_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {PROPERTY_TYPE_LABELS[t]}
                          </option>
                        ))}
                        {query.propertyType &&
                        !HERO_PROPERTY_TYPES.includes(query.propertyType as PropertyType) &&
                        (PROPERTY_TYPES as readonly string[]).includes(query.propertyType) ? (
                          <option value={query.propertyType}>
                            {PROPERTY_TYPE_LABELS[query.propertyType as PropertyType]}
                          </option>
                        ) : null}
                      </select>
                    </span>
                  </label>
                </HeroMachineField>

                <MagneticButton
                  type="submit"
                  className="flex h-[3.5rem] items-center justify-center gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-brand-foreground hover:bg-brand-hover sm:px-8"
                >
                  <Search className="size-4" aria-hidden />
                  Search
                </MagneticButton>
              </div>
              <p className="relative z-[1] mt-3 px-2 text-[12px] text-muted-foreground sm:px-3">
                Price, surface, and bedrooms respond in{" "}
                <a href="#search-results" className="font-medium text-brand hover:underline">
                  filter instruments
                </a>
                .
              </p>
            </LiquidGlassSurface>
          </SearchControlMachine>
        </form>

        <p className="mt-6 text-center text-[13px] text-muted-foreground">{trustLine}</p>
      </div>
    </section>
  );
}
