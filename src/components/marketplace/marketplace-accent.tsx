"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useMarketplaceRootRef } from "@/components/marketplace/marketplace-root-ref";
import { usePathname, useSearchParams } from "next/navigation";

import {
  accentModeToSurfaceMode,
  browseModeToAccentMode,
  clearSellIntentInSession,
  isMarketplacePropertyDetailPath,
  pathnameUsesSellSurfaceMode,
  MARKETPLACE_MODE_CHANGED_EVENT,
  readSellIntentFromSession,
  resolveMarketplaceBrowseMode,
  transactionTypeToAccentMode,
  writeBrowseModeToSession,
  type MarketplaceAccentMode,
  type MarketplaceBrowseMode,
} from "@/lib/marketplace/marketplace-mode";

type MarketplaceAccentOverrideContextValue = {
  listingTransactionType: string | null;
  setListingTransactionType: (value: string | null) => void;
};

const MarketplaceAccentOverrideContext =
  createContext<MarketplaceAccentOverrideContextValue | null>(null);

export function MarketplaceAccentOverrideProvider({ children }: { children: ReactNode }) {
  const [listingTransactionType, setListingTransactionType] = useState<string | null>(null);
  const value = useMemo(
    () => ({ listingTransactionType, setListingTransactionType }),
    [listingTransactionType],
  );
  return (
    <MarketplaceAccentOverrideContext.Provider value={value}>
      {children}
    </MarketplaceAccentOverrideContext.Provider>
  );
}

function resolveAccentMode(
  pathname: string,
  urlTransactionType: string | null,
  listingTransactionType: string | null,
): MarketplaceAccentMode {
  if (pathnameUsesSellSurfaceMode(pathname) && readSellIntentFromSession()) {
    return "sell";
  }

  if (isMarketplacePropertyDetailPath(pathname) && listingTransactionType) {
    return transactionTypeToAccentMode(listingTransactionType);
  }

  const browseMode = resolveMarketplaceBrowseMode({
    urlTransactionType,
    listingTransactionType: isMarketplacePropertyDetailPath(pathname)
      ? listingTransactionType
      : null,
    pathname,
  });

  return browseModeToAccentMode(browseMode);
}

export function MarketplaceAccentSync() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rootRef = useMarketplaceRootRef();
  const overrideCtx = useContext(MarketplaceAccentOverrideContext);
  const urlTransactionType = searchParams.get("transactionType");
  const listingTransactionType = overrideCtx?.listingTransactionType ?? null;
  const [modeTick, setModeTick] = useState(0);

  useEffect(() => {
    const refresh = () => setModeTick((n) => n + 1);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener(MARKETPLACE_MODE_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener(MARKETPLACE_MODE_CHANGED_EVENT, refresh);
    };
  }, []);

  useEffect(() => {
    const root = rootRef?.current;
    if (!root) return;
    const mode = resolveAccentMode(pathname, urlTransactionType, listingTransactionType);
    root.setAttribute("data-marketplace-mode", accentModeToSurfaceMode(mode));
  }, [rootRef, pathname, urlTransactionType, listingTransactionType, modeTick]);

  useEffect(() => {
    if (urlTransactionType === "rent" || urlTransactionType === "sale") {
      writeBrowseModeToSession(urlTransactionType);
      clearSellIntentInSession();
    }
  }, [pathname, urlTransactionType]);

  return null;
}

/** Current browse mode for nav, hero copy, and links (client-only session fallback). */
export function useMarketplaceBrowseMode(): MarketplaceBrowseMode {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const listingTransactionType = useMarketplaceListingTransactionType();
  const urlTransactionType = searchParams.get("transactionType");

  const [sessionTick, setSessionTick] = useState(0);

  useEffect(() => {
    const refresh = () => setSessionTick((n) => n + 1);
    window.addEventListener(MARKETPLACE_MODE_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(MARKETPLACE_MODE_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return useMemo(() => {
    void sessionTick;
    return resolveMarketplaceBrowseMode({
      urlTransactionType,
      listingTransactionType,
      pathname,
    });
  }, [urlTransactionType, listingTransactionType, pathname, sessionTick]);
}

/** Listing transaction type when viewing a property detail page (for nav highlight). */
export function useMarketplaceListingTransactionType(): string | null {
  const ctx = useContext(MarketplaceAccentOverrideContext);
  return ctx?.listingTransactionType ?? null;
}

/** Sets buy/rent accent on listing detail from the listing record (not URL). */
export function MarketplaceListingAccent({ transactionType }: { transactionType: string }) {
  const ctx = useContext(MarketplaceAccentOverrideContext);
  if (!ctx) {
    throw new Error("MarketplaceListingAccent must be used within MarketplaceAccentOverrideProvider");
  }
  const { setListingTransactionType } = ctx;

  useEffect(() => {
    setListingTransactionType(transactionType);
    return () => setListingTransactionType(null);
  }, [transactionType, setListingTransactionType]);

  return null;
}
