"use client";

import type { FormEvent, ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { useFloatingActionsOptional } from "@/components/floating-actions/floating-actions-context";
import { navigateToAddProperty } from "@/lib/marketplace/add-property-flow";
import { ShtepitHeroLogo } from "@/components/marketplace/shtepit-hero-logo";
import { HeroPropertyTypePicker } from "@/components/marketplace/spatial/hero-property-type-picker";
import { MarketplaceLanguageSwitcher } from "@/components/marketplace/marketplace-language-switcher";
import { useMarketplaceBrowseMode } from "@/components/marketplace/marketplace-accent";
import { MarketplaceModeNav } from "@/components/marketplace/spatial/marketplace-mode-nav";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import type { PopularMarketplaceLocation } from "@/lib/marketplace/queries";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import {
  Heart,
  PenLine,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const HeroDrawAreaOverlay = dynamic(
  () =>
    import("@/components/marketplace/hero-draw-area-overlay").then(
      (m) => m.HeroDrawAreaOverlay,
    ),
  { ssr: false },
);

export function InteractiveSearchHero({
  query,
  availabilityLine,
  popularAreas = [],
}: {
  query: MarketplaceListQuery;
  availabilityLine: ReactNode;
  popularAreas?: PopularMarketplaceLocation[];
}) {
  const locationPanelId = useId();
  const locationInputRef = useRef<HTMLInputElement>(null);
  const heroFormRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const floating = useFloatingActionsOptional();
  const [locationOpen, setLocationOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [drawOverlayOpen, setDrawOverlayOpen] = useState(false);

  const focusLocation = useCallback(() => {
    locationInputRef.current?.focus();
    setLocationOpen(true);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        focusLocation();
      }
      if (event.key === "Escape") {
        setLocationOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusLocation]);

  const onSubmit = (_event: FormEvent) => {
    setLocationOpen(false);
  };

  const citySuggestions = popularAreas.map((p) => p.city);
  const places = [...new Set([...citySuggestions, "Prishtina", "Prizren", "Peja", "Ferizaj", "Gjakova"])];

  const browseMode = useMarketplaceBrowseMode();
  const { t } = useMarketplaceLocale();

  const searchLabel =
    browseMode === "sale"
      ? t.hero.searchProperties
      : browseMode === "auction"
        ? t.hero.searchListings
        : t.hero.searchRentals;

  const openMapDraw = useCallback(() => {
    setDrawOverlayOpen(true);
  }, []);

  return (
    <div className="shtepit-hero-stack shtepit-hero-stack--portal">
      <form
        ref={heroFormRef}
        method="get"
        action="/marketplace#listings"
        className="shtepit-hero-form"
        onSubmit={onSubmit}
      >
        <section className="shtepit-hero shtepit-hero--portal" aria-label="Shtepit.com">
          <div className="shtepit-hero-portal__card">
            <header className="shtepit-hero-portal__brand">
              <ShtepitHeroLogo asLink />
              <p className="shtepit-hero-portal__tagline">{t.hero.brandStatement}</p>
            </header>

            <div className="shtepit-hero-portal__search-block">
              <MarketplaceModeNav variant="heroPortal" />

              <div className="shtepit-hero-portal__bar-wrap">
                <div className="shtepit-hero-portal__bar">
                  <label className="shtepit-hero-portal__bar-loc" htmlFor="marketplace-hero-q">
                    <Search className="shtepit-hero-portal__bar-search-icon" aria-hidden />
                    <input
                      ref={locationInputRef}
                      id="marketplace-hero-q"
                      name="q"
                      defaultValue={query.q}
                      placeholder="Prishtina, lagje ose zonë…"
                      autoComplete="off"
                      aria-expanded={locationOpen}
                      aria-controls={locationPanelId}
                      className="shtepit-hero-portal__bar-input"
                      onFocus={() => setLocationOpen(true)}
                      onBlur={() => {
                        window.setTimeout(() => setLocationOpen(false), 140);
                      }}
                    />
                  </label>

                  <span className="shtepit-hero-portal__bar-divider" aria-hidden />

                  <div className="shtepit-hero-portal__bar-type">
                    <HeroPropertyTypePicker variant="inline" defaultValue={query.propertyType ?? ""} />
                  </div>

                  <button
                    type="button"
                    className={cn(
                      "shtepit-hero-portal__bar-filter",
                      filtersOpen && "is-active",
                    )}
                    aria-expanded={filtersOpen}
                    aria-label={t.hero.minPrice}
                    onClick={() => setFiltersOpen((open) => !open)}
                  >
                    <SlidersHorizontal className="size-[18px]" aria-hidden />
                  </button>

                  <button type="submit" className="shtepit-hero-portal__bar-cta" aria-label={searchLabel}>
                    <Search className="size-[17px] stroke-[2.5]" aria-hidden />
                    <span>{t.hero.searchCta}</span>
                  </button>
                </div>

                {filtersOpen ? (
                  <div className="shtepit-hero-portal__filters">
                    <label className="shtepit-hero-portal__filter">
                      <span>{t.hero.minPrice}</span>
                      <input
                        type="number"
                        name="minPrice"
                        min={0}
                        step={50}
                        inputMode="numeric"
                        defaultValue={query.minPrice ?? ""}
                        placeholder="0"
                        aria-label={t.filters.minPrice}
                      />
                    </label>
                    <label className="shtepit-hero-portal__filter">
                      <span>{t.hero.maxPrice}</span>
                      <input
                        type="number"
                        name="maxPrice"
                        min={0}
                        step={50}
                        inputMode="numeric"
                        defaultValue={query.maxPrice ?? ""}
                        placeholder="Any"
                        aria-label={t.filters.maxPrice}
                      />
                    </label>
                  </div>
                ) : null}

                {locationOpen ? (
                  <div
                    id={locationPanelId}
                    role="listbox"
                    className="shtepit-hero-portal__places"
                    onMouseDown={(event) => event.preventDefault()}
                  >
                    <p className="shtepit-hero-portal__places-title">{t.hero.whereLooking}</p>
                    <ul className="shtepit-hero-portal__places-list">
                      {places.slice(0, 8).map((place) => (
                        <li key={place}>
                          <button
                            type="button"
                            className="shtepit-hero-portal__places-option"
                            onClick={() => {
                              if (locationInputRef.current) {
                                locationInputRef.current.value = place;
                              }
                              setLocationOpen(false);
                            }}
                          >
                            {place}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="shtepit-hero-portal__trust">{availabilityLine}</div>
          </div>
        </section>
      </form>

      <ul className="shtepit-hero-portal__quick">
        <li>
          <button
            type="button"
            className="shtepit-hero-portal__quick-item shtepit-hero-portal__quick-item--ai"
            onClick={() => floating?.openAiFinder()}
          >
          <span className="shtepit-hero-portal__quick-icon" aria-hidden>
            <Sparkles className="size-[22px]" strokeWidth={2.1} />
          </span>
          <span className="shtepit-hero-portal__quick-label">{t.hero.quickAi}</span>
        </button>
        </li>
        <li>
        <button
          type="button"
          className="shtepit-hero-portal__quick-item shtepit-hero-portal__quick-item--publish"
          onClick={() => navigateToAddProperty(router)}
        >
          <span className="shtepit-hero-portal__quick-icon" aria-hidden>
            <Plus className="size-[22px]" strokeWidth={2.4} />
          </span>
          <span className="shtepit-hero-portal__quick-label">{t.hero.quickPublish}</span>
        </button>
        </li>
        <li>
        <button
          type="button"
          className="shtepit-hero-portal__quick-item shtepit-hero-portal__quick-item--map"
          onClick={openMapDraw}
        >
          <span className="shtepit-hero-portal__quick-icon" aria-hidden>
            <PenLine className="size-[21px]" strokeWidth={2.2} />
          </span>
          <span className="shtepit-hero-portal__quick-label">{t.hero.quickMap}</span>
        </button>
        </li>
        <li>
        <Link href="/marketplace/favorites" className="shtepit-hero-portal__quick-item shtepit-hero-portal__quick-item--fav">
          <span className="shtepit-hero-portal__quick-icon" aria-hidden>
            <Heart className="size-[21px]" strokeWidth={2.2} />
          </span>
          <span className="shtepit-hero-portal__quick-label">{t.hero.quickFavorites}</span>
        </Link>
        </li>
        <li className="shtepit-hero-portal__quick-item shtepit-hero-portal__quick-item--lang">
          <MarketplaceLanguageSwitcher className="shtepit-lang-switch--portal" />
        </li>
      </ul>

      <HeroDrawAreaOverlay
        open={drawOverlayOpen}
        onOpenChange={setDrawOverlayOpen}
        query={query}
        heroFormRef={heroFormRef}
      />
    </div>
  );
}

export function ShtepitAvailabilityStat({
  count,
  pulse = true,
}: {
  count: number;
  pulse?: boolean;
}) {
  const { t } = useMarketplaceLocale();
  if (count <= 0) {
    return (
      <p className="shtepit-hero-portal__trust-empty">{t.availability.empty}</p>
    );
  }
  const label = count === 1 ? t.availability.one : t.availability.many;
  return (
    <p className="shtepit-hero-portal__trust-line">
      {pulse ? <span className="shtepit-live-dot" aria-hidden /> : null}
      <span>
        <strong>{count.toLocaleString()}</strong> {label}
      </span>
      <span className="shtepit-hero-portal__trust-badge" aria-hidden>
        Shtepit
      </span>
    </p>
  );
}
