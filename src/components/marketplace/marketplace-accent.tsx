"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

import {
  accentModeToSurfaceMode,
  transactionTypeToAccentMode,
  type MarketplaceAccentMode,
} from "@/lib/marketplace/marketplace-mode";

type MarketplaceAccentOverrideContextValue = {
  listingTransactionType: string | null;
  setListingTransactionType: (value: string | null) => void;
};

const MarketplaceAccentOverrideContext =
  createContext<MarketplaceAccentOverrideContextValue | null>(null);

const MarketplaceRootRefContext =
  createContext<RefObject<HTMLDivElement | null> | null>(null);

export function MarketplaceRootRefProvider({
  rootRef,
  children,
}: {
  rootRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <MarketplaceRootRefContext.Provider value={rootRef}>{children}</MarketplaceRootRefContext.Provider>
  );
}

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
  if (pathname.startsWith("/marketplace/") && pathname !== "/marketplace") {
    if (listingTransactionType) {
      return transactionTypeToAccentMode(listingTransactionType);
    }
    return "default";
  }
  if (pathname === "/marketplace") {
    return transactionTypeToAccentMode(urlTransactionType);
  }
  return "default";
}

export function MarketplaceAccentSync() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rootRef = useContext(MarketplaceRootRefContext);
  const overrideCtx = useContext(MarketplaceAccentOverrideContext);
  const urlTransactionType = searchParams.get("transactionType");
  const listingTransactionType = overrideCtx?.listingTransactionType ?? null;

  useEffect(() => {
    const root = rootRef?.current;
    if (!root) return;
    const mode = resolveAccentMode(pathname, urlTransactionType, listingTransactionType);
    root.setAttribute("data-marketplace-mode", accentModeToSurfaceMode(mode));
  }, [rootRef, pathname, urlTransactionType, listingTransactionType]);

  return null;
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
