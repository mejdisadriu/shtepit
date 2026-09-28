"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Loader2, MapPin, Search, Sparkles } from "lucide-react";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { marketplaceListHrefFromAiState } from "@/lib/marketplace/ai-search/client-navigate";
import {
  getOrCreateMarketplaceAiSessionId,
  persistMarketplaceAiSessionId,
} from "@/lib/marketplace/ai-search/session-id";
import type { MarketplaceAiFinderResult } from "@/lib/marketplace/ai-finder-types";
import { cn } from "@/lib/utils";

const PRESERVE_PARAMS = ["transactionType", "view", "sort", "propertyType"] as const;

export function MarketplaceHeaderLocationSearch({ className }: { className?: string }) {
  const { t } = useMarketplaceLocale();
  const searchParams = useSearchParams();
  const defaultQ = searchParams.get("q") ?? "";

  return (
    <form
      method="get"
      action="/marketplace#listings"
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

export function MarketplaceHeaderAskAiSearch({ className }: { className?: string }) {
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
        router.push(`/marketplace?q=${encodeURIComponent(trimmed)}#listings`);
        return;
      }

      if (data.status === "error") {
        router.push(marketplaceListHrefFromAiState(undefined, trimmed));
        return;
      }

      router.push(marketplaceListHrefFromAiState(data.searchState, trimmed));
    } catch {
      router.push(`/marketplace?q=${encodeURIComponent(trimmed)}#listings`);
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <form
      className={cn("shtepit-header-ask-ai-search shtepit-header-ask-ai-search--nav", className)}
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
