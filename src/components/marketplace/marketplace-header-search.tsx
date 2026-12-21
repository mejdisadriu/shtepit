"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { Loader2, MapPin, Search, Sparkles } from "lucide-react";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { marketplaceListHrefFromAiState } from "@/lib/marketplace/ai-search/client-navigate";
import {
  getOrCreateMarketplaceAiSessionId,
  persistMarketplaceAiSessionId,
} from "@/lib/marketplace/ai-search/session-id";
import type { MarketplaceAiFinderResult } from "@/lib/marketplace/ai-finder-types";
import { sortedKosovoCitiesForPicker } from "@/lib/geo/kosovo-cities";
import { marketplaceBrowseHref } from "@/lib/routing/site-paths";
import { marketplaceListQuerySchema } from "@/lib/validation/marketplace";
import { cn } from "@/lib/utils";

const PRESERVE_PARAMS = ["transactionType", "view", "sort", "propertyType", "city"] as const;

const HEADER_CITY_SUGGESTIONS = sortedKosovoCitiesForPicker().slice(0, 12);

function PreserveMarketplaceParams() {
  const searchParams = useSearchParams();
  return (
    <>
      {PRESERVE_PARAMS.map((key) => {
        const value = searchParams.get(key);
        if (!value) return null;
        return <input key={key} type="hidden" name={key} value={value} />;
      })}
    </>
  );
}

/** Hero-style location search for the sticky header (city / area picker). */
export function MarketplaceHeaderLocationDock({ className }: { className?: string }) {
  const { t } = useMarketplaceLocale();
  const searchParams = useSearchParams();
  const panelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const queryFromUrl = searchParams.get("q") ?? "";
  const [value, setValue] = useState(queryFromUrl);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setValue(queryFromUrl));
  }, [queryFromUrl]);

  const hasValue = value.trim().length > 0;

  return (
    <form
      method="get"
      action="/#listings"
      className={cn(
        "shtepit-header-location-dock",
        (focused || open) && "is-focused",
        className,
      )}
      role="search"
      aria-label={t.hero.whereLooking}
      onSubmit={() => {
        setOpen(false);
        setFocused(false);
      }}
    >
      <PreserveMarketplaceParams />
      <label htmlFor="shtepit-header-location-q" className="shtepit-header-location-dock__label">
        <MapPin className="size-3.5 stroke-[2.5]" aria-hidden />
        <span>{t.hero.whereLooking}</span>
      </label>
      <div
        className={cn(
          "shtepit-header-location-dock__shell",
          (focused || open) && "is-active",
        )}
      >
        <span className="shtepit-header-location-dock__pin" aria-hidden>
          <MapPin className="size-[17px] stroke-[2.5]" />
        </span>
        <input
          ref={inputRef}
          id="shtepit-header-location-q"
          type="text"
          name="q"
          role="combobox"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={cn(
            "shtepit-header-location-dock__input",
            hasValue ? "has-value" : "is-empty",
            focused && "is-focused",
          )}
          placeholder={t.hero.locationPlaceholderLong}
          autoComplete="off"
          aria-expanded={open}
          aria-controls={panelId}
          enterKeyHint="search"
          onFocus={() => {
            setOpen(true);
            setFocused(true);
          }}
          onBlur={() => {
            window.setTimeout(() => {
              setOpen(false);
              setFocused(false);
            }, 140);
          }}
        />
        <button
          type="submit"
          className="shtepit-header-location-dock__submit"
          aria-label={t.header.locationSearch}
        >
          <Search className="size-4 stroke-[2.35]" aria-hidden />
        </button>
      </div>
      {open ? (
        <div
          id={panelId}
          role="listbox"
          className="shtepit-header-location-dock__panel"
          onMouseDown={(event) => event.preventDefault()}
        >
          <p className="shtepit-hero__location-panel-title">Popular areas</p>
          <ul className="shtepit-hero__location-panel-list">
            {HEADER_CITY_SUGGESTIONS.map((place) => (
              <li key={place}>
                <button
                  type="button"
                  className="shtepit-hero__location-option"
                  onClick={() => {
                    setValue(place);
                    setOpen(false);
                    setFocused(false);
                    window.setTimeout(() => inputRef.current?.focus(), 0);
                  }}
                >
                  {place}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </form>
  );
}

export function MarketplaceHeaderLocationSearch({ className }: { className?: string }) {
  const { t } = useMarketplaceLocale();
  const searchParams = useSearchParams();
  const defaultQ = searchParams.get("q") ?? "";

  return (
    <form
      method="get"
      action="/#listings"
      className={cn(
        "shtepit-header-location-search shtepit-header-location-search--prominent",
        className,
      )}
      role="search"
      aria-label={t.hero.whereLooking}
    >
      {PRESERVE_PARAMS.map((key) => {
        const value = searchParams.get(key);
        if (!value) return null;
        return <input key={key} type="hidden" name={key} value={value} />;
      })}
      <span className="shtepit-header-location-search__pin" aria-hidden>
        <MapPin className="size-[1.15rem] stroke-[2.4]" />
      </span>
      <input
        type="search"
        name="q"
        defaultValue={defaultQ}
        className="shtepit-header-location-search__input"
        placeholder={t.header.locationPlaceholder}
        autoComplete="off"
        enterKeyHint="search"
      />
      <button
        type="submit"
        className="shtepit-header-location-search__submit"
        aria-label={t.header.locationSearch}
      >
        <Search className="size-[1.05rem] stroke-[2.4]" aria-hidden />
      </button>
    </form>
  );
}

export function MarketplaceHeaderAskAiSearch({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { t } = useMarketplaceLocale();
  const router = useRouter();
  const [aiMessage, setAiMessage] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  const onAiSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = aiMessage.trim();
    if (!trimmed || aiBusy) return;

    setAiBusy(true);
    try {
      const res = await fetch("/api/marketplace/ai/find", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          sessionId: getOrCreateMarketplaceAiSessionId(),
        }),
      });

      const data = (await res.json()) as MarketplaceAiFinderResult;
      if ("sessionId" in data && data.sessionId) {
        persistMarketplaceAiSessionId(data.sessionId);
      }

      if (data.status === "not_configured") {
        router.push(
          marketplaceBrowseHref(
            marketplaceListQuerySchema.parse({ q: trimmed, page: 1 }),
          ),
        );
        return;
      }

      if (data.status === "error") {
        router.push(marketplaceListHrefFromAiState(undefined, trimmed));
        return;
      }

      router.push(marketplaceListHrefFromAiState(data.searchState, trimmed));
    } catch {
      router.push(
        marketplaceBrowseHref(
          marketplaceListQuerySchema.parse({ q: trimmed, page: 1 }),
        ),
      );
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <form
      className={cn(
        "shtepit-header-ask-ai-search shtepit-header-ask-ai-search--nav",
        compact && "shtepit-header-ask-ai-search--compact",
        className,
      )}
      role="search"
      aria-label={t.askAi.aria}
      onSubmit={(event) => void onAiSubmit(event)}
    >
      <span className="shtepit-header-ask-ai-search__brand" aria-hidden>
        <Sparkles className="shtepit-header-ask-ai-search__icon size-[1.1rem] stroke-[2.25]" />
        <span className="shtepit-header-ask-ai-search__brand-label">{t.askAi.label}</span>
      </span>
      <input
        type="search"
        name="aiQuery"
        value={aiMessage}
        onChange={(event) => setAiMessage(event.target.value)}
        className="shtepit-header-ask-ai-search__input"
        placeholder={t.header.askAiShortPlaceholder}
        autoComplete="off"
        enterKeyHint="search"
        disabled={aiBusy}
      />
      <button
        type="submit"
        className="shtepit-header-ask-ai-search__submit"
        aria-label={t.header.askAiSearch}
        disabled={aiBusy || !aiMessage.trim()}
      >
        {aiBusy ? (
          <Loader2 className="size-[1.05rem] animate-spin" aria-hidden />
        ) : (
          <Search className="size-[1.05rem] stroke-[2.4]" aria-hidden />
        )}
      </button>
    </form>
  );
}
