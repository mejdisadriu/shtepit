"use client";

import type { FormEvent, ReactNode } from "react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { HeroCinematicAtmosphere } from "@/components/marketplace/spatial/hero-cinematic-atmosphere";
import { HeroPropertyTypePicker } from "@/components/marketplace/spatial/hero-property-type-picker";
import { ShtepitHeroLogo } from "@/components/marketplace/shtepit-hero-logo";
import { MarketplaceLanguageSwitcher } from "@/components/marketplace/marketplace-language-switcher";
import { useMarketplaceBrowseMode } from "@/components/marketplace/marketplace-accent";
import { MarketplaceModeNav } from "@/components/marketplace/spatial/marketplace-mode-nav";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import type { PopularMarketplaceLocation } from "@/lib/marketplace/queries";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { MapPin, PenLine, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const HeroDrawAreaOverlay = dynamic(
  () =>
    import("@/components/marketplace/hero-draw-area-overlay").then(
      (m) => m.HeroDrawAreaOverlay,
    ),
  { ssr: false },
);

const NEIGHBORHOOD_SUGGESTIONS = [
  "Ulpiana",
  "Bregu i Diellit",
  "Veternik",
  "Mati 1",
  "Dardania",
  "Arberia",
];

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
  const [locationOpen, setLocationOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [drawOverlayOpen, setDrawOverlayOpen] = useState(false);

  const focusLocation = useCallback(() => {
    locationInputRef.current?.focus();
    setLocationOpen(true);
    setFocused(true);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        focusLocation();
      }
      if (event.key === "Escape") {
        setLocationOpen(false);
        setFocused(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusLocation]);

  const onSubmit = (_event: FormEvent) => {
    setLocationOpen(false);
    setFocused(false);
  };

  const citySuggestions = popularAreas.map((p) => p.city);
  const places = [...new Set([...citySuggestions, "Prishtina", "Prizren", "Peja", "Ferizaj"])];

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
    <div className="shtepit-hero-stack shtepit-hero-stack--blue-bleed">
      <form
        ref={heroFormRef}
        method="get"
        action="/marketplace"
        className="shtepit-hero-form"
        onSubmit={onSubmit}
      >
        <section
          className="shtepit-hero shtepit-hero--landscape shtepit-hero--cosmos shtepit-hero--cinematic"
          aria-label="Shtepit.com"
        >
          <div className="shtepit-hero__sky" aria-hidden>
            <HeroCinematicAtmosphere />
          </div>

          <div className="shtepit-hero__landscape-inner">
            <div className="shtepit-hero__mode-zone">
              <div className="shtepit-hero__logo-map-backdrop" aria-hidden>
                <span className="shtepit-hero__logo-map-backdrop-glow" />
                <span className="shtepit-hero__logo-map-backdrop-shape" />
              </div>
              <h1 className="shtepit-hero__mode-logo">
                <span className="sr-only">Shtepit.com</span>
                <ShtepitHeroLogo asLink />
              </h1>
              <MarketplaceModeNav variant="heroLandscape" />
            </div>

            <div className="shtepit-hero__grass-zone">
              <div
                className={cn(
                  "shtepit-hero__location-dock shtepit-hero__location-dock--glass",
                  (focused || locationOpen) && "is-focused",
                )}
              >
                <div className="shtepit-hero__location-dock-glass" aria-hidden />
                <label htmlFor="marketplace-hero-q" className="shtepit-hero__location-label">
                  <MapPin className="shtepit-hero__location-label-icon" aria-hidden />
                  {t.hero.whereLooking}
                </label>
                <div
                  className={cn(
                    "shtepit-hero__location-shell",
                    (focused || locationOpen) && "is-active",
                  )}
                >
                  <div className="shtepit-hero__location-row">
                    <span className="shtepit-hero__pin-well" aria-hidden>
                      <MapPin className="size-[21px] stroke-[2.5]" />
                    </span>
                    <input
                    ref={locationInputRef}
                    id="marketplace-hero-q"
                    name="q"
                    defaultValue={query.q}
                    placeholder="Prishtina, neighborhood or area"
                    autoComplete="off"
                    aria-expanded={locationOpen}
                    aria-controls={locationPanelId}
                    className="shtepit-hero__location-input"
                    onFocus={() => {
                      setLocationOpen(true);
                      setFocused(true);
                    }}
                    onBlur={() => {
                      window.setTimeout(() => setLocationOpen(false), 140);
                    }}
                  />
                  <button
                    type="submit"
                    className="shtepit-hero__search-well"
                    aria-label={searchLabel}
                  >
                    <Search className="size-5 stroke-[2.35]" aria-hidden />
                  </button>
                  </div>
                </div>

                <div className="shtepit-hero__filter-row">
                  <label className="shtepit-hero__filter-chip shtepit-hero__filter-chip--price">
                    <span className="shtepit-hero__filter-chip-label">{t.hero.minPrice}</span>
                    <span className="shtepit-hero__filter-chip-field">
                      <span className="shtepit-hero__filter-currency" aria-hidden>
                        €
                      </span>
                      <input
                        type="number"
                        name="minPrice"
                        min={0}
                        step={50}
                        inputMode="numeric"
                        className="shtepit-hero__filter-input"
                        defaultValue={query.minPrice ?? ""}
                        placeholder="0"
                        aria-label={t.filters.minPrice}
                      />
                    </span>
                  </label>
                  <label className="shtepit-hero__filter-chip shtepit-hero__filter-chip--price">
                    <span className="shtepit-hero__filter-chip-label">{t.hero.maxPrice}</span>
                    <span className="shtepit-hero__filter-chip-field">
                      <span className="shtepit-hero__filter-currency" aria-hidden>
                        €
                      </span>
                      <input
                        type="number"
                        name="maxPrice"
                        min={0}
                        step={50}
                        inputMode="numeric"
                        className="shtepit-hero__filter-input"
                        defaultValue={query.maxPrice ?? ""}
                        placeholder="Any"
                        aria-label={t.filters.maxPrice}
                      />
                    </span>
                  </label>
                  <div className="shtepit-hero__filter-chip shtepit-hero__filter-chip--type">
                    <span className="shtepit-hero__filter-chip-label">{t.hero.propertyType}</span>
                    <HeroPropertyTypePicker
                      variant="dock"
                      defaultValue={query.propertyType ?? ""}
                    />
                  </div>
                </div>

                {locationOpen ? (
                  <div
                    id={locationPanelId}
                    role="listbox"
                    className="shtepit-hero__location-panel"
                    onMouseDown={(event) => event.preventDefault()}
                  >
                    <p className="shtepit-hero__location-panel-title">Popular areas</p>
                    <ul className="shtepit-hero__location-panel-list">
                      {places.slice(0, 8).map((place) => (
                        <li key={place}>
                          <button
                            type="button"
                            className="shtepit-hero__location-option"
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
          </div>

          <div className="shtepit-hero-post mx-auto w-full max-w-6xl px-1 sm:px-3 lg:max-w-[1180px]">
            <div className="shtepit-hero-post__filters flex flex-wrap items-end justify-between gap-3">
              <button type="button" className="shtepit-draw-area-btn" onClick={openMapDraw}>
                <PenLine className="size-4" aria-hidden />
                {t.hero.drawOnMap}
              </button>
              <MarketplaceLanguageSwitcher className="shtepit-lang-switch--hero shrink-0" />
            </div>
            <div className="shtepit-availability-line mt-3">{availabilityLine}</div>
          </div>
        </section>
      </form>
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
      <p className="text-[13px] text-muted-foreground">
        {t.availability.empty}
      </p>
    );
  }
  const label = count === 1 ? t.availability.one : t.availability.many;
  return (
    <p className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
      {pulse ? <span className="shtepit-live-dot" aria-hidden /> : null}
      <span>
        <strong className="font-semibold text-foreground">{count.toLocaleString()}</strong> {label}
      </span>
    </p>
  );
}
