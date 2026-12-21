"use client";

import type { FormEvent, ReactNode } from "react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { ShtepitHeroLogo } from "@/components/marketplace/shtepit-hero-logo";
import { HeroPropertyTypePicker } from "@/components/marketplace/spatial/hero-property-type-picker";
import { useMarketplaceBrowseMode } from "@/components/marketplace/marketplace-accent";
import { MarketplaceModeNav } from "@/components/marketplace/spatial/marketplace-mode-nav";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { sortedKosovoCitiesForPicker } from "@/lib/geo/kosovo-cities";
import type { PopularMarketplaceLocation } from "@/lib/marketplace/queries";
import {
  MAX_MARKETPLACE_SEARCH_LOCATIONS,
  parseSearchLocationSegments,
  serializeSearchLocations,
  splitLocationInput,
} from "@/lib/marketplace/search-locations";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { marketplaceQueryString } from "@/lib/validation/marketplace";
import { MapPin, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";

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
  const router = useRouter();
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationChips, setLocationChips] = useState<string[]>(() =>
    parseSearchLocationSegments(query.q),
  );
  const [locationDraft, setLocationDraft] = useState("");
  const [locationLimitHint, setLocationLimitHint] = useState(false);

  const atLocationLimit = locationChips.length >= MAX_MARKETPLACE_SEARCH_LOCATIONS;

  const addLocationChip = useCallback((raw: string) => {
    const value = raw.trim().replace(/,$/, "");
    if (!value) return false;

    setLocationChips((prev) => {
      if (prev.some((chip) => chip.toLowerCase() === value.toLowerCase())) {
        return prev;
      }
      if (prev.length >= MAX_MARKETPLACE_SEARCH_LOCATIONS) {
        setLocationLimitHint(true);
        return prev;
      }
      setLocationLimitHint(false);
      return [...prev, value];
    });

    setLocationDraft("");
    return true;
  }, []);

  const pickSuggestedPlace = useCallback(
    (place: string) => {
      setLocationDraft("");
      addLocationChip(place);
      setLocationOpen(false);
      window.setTimeout(() => locationInputRef.current?.focus(), 0);
    },
    [addLocationChip],
  );

  const removeLocationChip = useCallback((index: number) => {
    setLocationChips((prev) => prev.filter((_, i) => i !== index));
    setLocationLimitHint(false);
  }, []);

  const ingestLocationDraft = useCallback((value: string) => {
    if (!/[,|;]/.test(value)) {
      setLocationDraft(value);
      setLocationOpen(true);
      setLocationLimitHint(false);
      return;
    }

    const parts = value.split(/[,|;]/);
    const remainder = (parts.pop() ?? "").trimStart();

    setLocationChips((prev) => {
      const next = [...prev];
      let hitLimit = false;
      for (const part of parts) {
        const segment = part.trim();
        if (!segment) continue;
        if (next.some((chip) => chip.toLowerCase() === segment.toLowerCase())) continue;
        if (next.length >= MAX_MARKETPLACE_SEARCH_LOCATIONS) {
          hitLimit = true;
          break;
        }
        next.push(segment);
      }
      setLocationLimitHint(hitLimit);
      return next;
    });
    setLocationDraft(remainder);
    setLocationOpen(true);
  }, []);

  const commitDraftSegments = useCallback(() => {
    const segments = splitLocationInput(locationDraft);
    if (segments.length <= 1) {
      if (segments[0]) addLocationChip(segments[0]);
      return;
    }
    ingestLocationDraft(`${locationDraft},`);
  }, [addLocationChip, ingestLocationDraft, locationDraft]);

  const buildSubmittedQuery = useCallback(() => {
    const merged = [...locationChips];
    const draft = locationDraft.trim();
    if (
      draft &&
      merged.length < MAX_MARKETPLACE_SEARCH_LOCATIONS &&
      !merged.some((chip) => chip.toLowerCase() === draft.toLowerCase())
    ) {
      merged.push(draft);
    }
    return serializeSearchLocations(merged);
  }, [locationChips, locationDraft]);

  const buildLiveSearchQuery = buildSubmittedQuery;

  useEffect(() => {
    const nextQ = buildLiveSearchQuery();
    const currentQ = query.q.trim();
    if (nextQ === currentQ) return;

    const delay = locationDraft.trim().length >= 2 ? 420 : 180;
    const timer = window.setTimeout(() => {
      const href = `/${marketplaceQueryString({ ...query, q: nextQ, page: 1 })}#listings`;
      router.replace(href, { scroll: false });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    buildLiveSearchQuery,
    locationChips,
    locationDraft,
    query,
    router,
  ]);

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

  const onSubmit = (event: FormEvent) => {
    const q = buildSubmittedQuery();
    setLocationChips(parseSearchLocationSegments(q));
    setLocationDraft("");
    setLocationOpen(false);
    const form = event.currentTarget as HTMLFormElement;
    const hidden = form.elements.namedItem("q") as HTMLInputElement | null;
    if (hidden) hidden.value = q;
  };

  const places = useMemo(() => {
    const raw = [...popularAreas.map((p) => p.city), ...sortedKosovoCitiesForPicker()];
    const seen = new Set<string>();
    return raw.filter((place) => {
      const key = place.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [popularAreas]);

  const availablePlaces = useMemo(() => {
    const selected = new Set(locationChips.map((chip) => chip.toLowerCase()));
    return places.filter((place) => !selected.has(place.toLowerCase()));
  }, [places, locationChips]);

  const suggestedPlaces = useMemo(() => {
    const needle = locationDraft.trim().toLowerCase();
    if (!needle) return availablePlaces.slice(0, 8);
    return availablePlaces.filter((place) => place.toLowerCase().includes(needle)).slice(0, 8);
  }, [availablePlaces, locationDraft]);

  const showLocationPanel =
    locationOpen &&
    !atLocationLimit &&
    (suggestedPlaces.length > 0 || locationDraft.trim().length > 0 || locationChips.length === 0);

  const browseMode = useMarketplaceBrowseMode();
  const { t } = useMarketplaceLocale();

  const searchLabel =
    browseMode === "sale"
      ? t.hero.searchProperties
      : browseMode === "auction"
        ? t.hero.searchListings
        : t.hero.searchRentals;

  return (
    <div className="shtepit-hero-stack shtepit-hero-stack--portal">
      <form
        method="get"
        action="/#listings"
        className="shtepit-hero-form shtepit-hero-form--portal"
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

              <div className="shtepit-hero-portal__glass">
                <p className="shtepit-hero-portal__glass-heading">
                  <MapPin className="size-3.5 shrink-0 text-[#60a5fa]" aria-hidden />
                  <span>{t.hero.whereLooking}</span>
                </p>

                <div className="shtepit-hero-portal__loc-row-wrap">
                  <div className="shtepit-hero-portal__loc-row">
                    <span className="shtepit-hero-portal__loc-pin" aria-hidden>
                      <MapPin className="size-[1.15rem]" strokeWidth={2.35} />
                    </span>

                    <label className="shtepit-hero-portal__loc-field" htmlFor="marketplace-hero-q">
                      {locationChips.map((place, index) => (
                        <span key={`${place}-${index}`} className="shtepit-hero-portal__loc-chip">
                          <span className="shtepit-hero-portal__loc-chip-label">{place}</span>
                          <button
                            type="button"
                            className="shtepit-hero-portal__loc-chip-remove"
                            aria-label={`${t.hero.locationRemove}: ${place}`}
                            onClick={() => removeLocationChip(index)}
                          >
                            <X className="size-3.5" aria-hidden />
                          </button>
                        </span>
                      ))}
                      <input
                        ref={locationInputRef}
                        id="marketplace-hero-q"
                        role="combobox"
                        value={locationDraft}
                        placeholder={
                          atLocationLimit
                            ? t.hero.locationMax.replace(
                                "{max}",
                                String(MAX_MARKETPLACE_SEARCH_LOCATIONS),
                              )
                            : locationChips.length > 0
                              ? t.hero.locationAddAnother
                              : t.hero.locationPlaceholderLong
                        }
                        autoComplete="off"
                        aria-expanded={locationOpen}
                        aria-controls={locationPanelId}
                        className="shtepit-hero-portal__bar-input"
                        disabled={atLocationLimit}
                        onChange={(event) => {
                          ingestLocationDraft(event.target.value);
                        }}
                        onFocus={() => setLocationOpen(true)}
                        onBlur={() => {
                          window.setTimeout(() => {
                            setLocationOpen(false);
                          }, 180);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "," || event.key === ";") {
                            event.preventDefault();
                            if (addLocationChip(locationDraft)) {
                              setLocationOpen(false);
                              window.setTimeout(() => locationInputRef.current?.focus(), 0);
                            }
                            return;
                          }
                          if (event.key === "Enter" && locationDraft.trim()) {
                            event.preventDefault();
                            if (/[,|;]/.test(locationDraft)) {
                              commitDraftSegments();
                              setLocationOpen(false);
                              window.setTimeout(() => locationInputRef.current?.focus(), 0);
                            } else if (addLocationChip(locationDraft)) {
                              setLocationOpen(false);
                              window.setTimeout(() => locationInputRef.current?.focus(), 0);
                            }
                            return;
                          }
                          if (event.key === "Backspace" && !locationDraft && locationChips.length > 0) {
                            removeLocationChip(locationChips.length - 1);
                          }
                        }}
                      />
                      <input type="hidden" name="q" value={buildSubmittedQuery()} readOnly />
                    </label>

                    <button
                      type="submit"
                      className="shtepit-hero-portal__loc-submit"
                      aria-label={searchLabel}
                    >
                      <Search className="size-[1.15rem] stroke-[2.5]" aria-hidden />
                    </button>
                  </div>

                  {showLocationPanel ? (
                    <div
                      id={locationPanelId}
                      role="listbox"
                      className="shtepit-hero-portal__places"
                      onMouseDown={(event) => event.preventDefault()}
                    >
                      <p className="shtepit-hero-portal__places-title">
                        {locationDraft.trim() ? t.hero.locationSuggestions : t.hero.whereLooking}
                      </p>
                      {suggestedPlaces.length > 0 ? (
                        <ul className="shtepit-hero-portal__places-list">
                          {suggestedPlaces.map((place) => (
                            <li key={place}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={false}
                                className="shtepit-hero-portal__places-option"
                                onClick={() => pickSuggestedPlace(place)}
                              >
                                {place}
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="shtepit-hero-portal__places-empty">{t.hero.locationNoMatch}</p>
                      )}
                    </div>
                  ) : null}

                  {locationLimitHint ? (
                    <p className="shtepit-hero-portal__loc-limit" role="status">
                      {t.hero.locationMax.replace("{max}", String(MAX_MARKETPLACE_SEARCH_LOCATIONS))}
                    </p>
                  ) : null}
                </div>

                <div className="shtepit-hero-portal__filter-row">
                  <label className="shtepit-hero-portal__filter-field">
                    <span>{t.hero.minPrice}</span>
                    <span className="shtepit-hero-portal__filter-value">
                      <span className="shtepit-hero-portal__filter-currency" aria-hidden>
                        €
                      </span>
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
                    </span>
                  </label>
                  <label className="shtepit-hero-portal__filter-field">
                    <span>{t.hero.maxPrice}</span>
                    <span className="shtepit-hero-portal__filter-value">
                      <span className="shtepit-hero-portal__filter-currency" aria-hidden>
                        €
                      </span>
                      <input
                        type="number"
                        name="maxPrice"
                        min={0}
                        step={50}
                        inputMode="numeric"
                        defaultValue={query.maxPrice ?? ""}
                        placeholder={t.hero.priceAny}
                        aria-label={t.filters.maxPrice}
                      />
                    </span>
                  </label>
                  <div className="shtepit-hero-portal__filter-field shtepit-hero-portal__filter-field--type">
                    <span>{t.hero.propertyType}</span>
                    <HeroPropertyTypePicker variant="glass" defaultValue={query.propertyType ?? ""} />
                  </div>
                </div>
              </div>
            </div>

            <div className="shtepit-hero-portal__trust">{availabilityLine}</div>
          </div>
        </section>
      </form>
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
