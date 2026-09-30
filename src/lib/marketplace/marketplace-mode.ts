import {
  marketplaceListQuerySchema,
  marketplaceQueryString,
  type MarketplaceListQuery,
} from "@/lib/validation/marketplace";

export type MarketplaceAccentMode = "default" | "rent" | "sale" | "auction" | "sell";

export type MarketplaceSurfaceMode = "rent" | "sale" | "auction" | "sell";

/** User-facing browse mode (Buy maps to listing transaction type `sale`). */
export type MarketplaceBrowseMode = "rent" | "sale" | "auction";

export const MARKETPLACE_SELL_INTENT_SESSION_KEY = "shtepit-marketplace-sell-intent";

export const MARKETPLACE_BROWSE_MODE_SESSION_KEY = "nexa-marketplace-browse-mode";

export const MARKETPLACE_MODE_CHANGED_EVENT = "nexa-marketplace-mode-changed";

function notifyMarketplaceModeChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(MARKETPLACE_MODE_CHANGED_EVENT));
}

export function pathnameUsesSellSurfaceMode(pathname: string): boolean {
  return (
    pathname === "/sign-in" ||
    pathname === "/sign-up" ||
    pathname === "/organizations/new" ||
    pathname === "/marketplace/list" ||
    pathname.startsWith("/marketplace/list/")
  );
}

export function isMarketplacePropertyDetailPath(pathname: string): boolean {
  return /^\/marketplace\/[^/]+$/.test(pathname) && pathname !== "/marketplace";
}

export function accentModeToSurfaceMode(mode: MarketplaceAccentMode): MarketplaceSurfaceMode {
  if (mode === "sale") return "sale";
  if (mode === "auction") return "auction";
  if (mode === "sell") return "sell";
  return "rent";
}

/** Maps listing / URL transaction type to accent mode. */
export function transactionTypeToAccentMode(
  transactionType: string | null | undefined,
): MarketplaceAccentMode {
  if (transactionType === "sale") return "sale";
  if (transactionType === "rent") return "rent";
  return "default";
}

export function browseModeToAccentMode(mode: MarketplaceBrowseMode): MarketplaceAccentMode {
  if (mode === "auction") return "auction";
  if (mode === "sale") return "sale";
  return "rent";
}

export function readBrowseModeFromSession(): MarketplaceBrowseMode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(MARKETPLACE_BROWSE_MODE_SESSION_KEY);
    if (raw === "rent" || raw === "sale" || raw === "auction") return raw;
    return null;
  } catch {
    return null;
  }
}

export function writeBrowseModeToSession(mode: MarketplaceBrowseMode): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(MARKETPLACE_BROWSE_MODE_SESSION_KEY, mode);
    notifyMarketplaceModeChanged();
  } catch {
    /* ignore */
  }
}

/**
 * Single browse-mode resolver: URL transaction type → listing type on detail → session → rent.
 */
export function resolveMarketplaceBrowseMode(input: {
  urlTransactionType: string | null;
  listingTransactionType: string | null;
  pathname: string;
}): MarketplaceBrowseMode {
  const { urlTransactionType, listingTransactionType, pathname } = input;

  if (urlTransactionType === "rent" || urlTransactionType === "sale") {
    return urlTransactionType;
  }

  if (isMarketplacePropertyDetailPath(pathname)) {
    if (listingTransactionType === "rent" || listingTransactionType === "sale") {
      return listingTransactionType;
    }
  }

  const sessionMode = readBrowseModeFromSession();
  if (sessionMode) return sessionMode;

  return "rent";
}

export function marketplaceHrefForBrowseMode(
  _mode: MarketplaceBrowseMode,
  baseQuery?: MarketplaceListQuery,
): string {
  const query = baseQuery ?? marketplaceListQuerySchema.parse({});
  return `/marketplace${marketplaceQueryString(query, {
    transactionType: undefined,
    page: 1,
  })}`;
}

export function readSellIntentFromSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(MARKETPLACE_SELL_INTENT_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function setSellIntentInSession(): void {
  try {
    sessionStorage.setItem(MARKETPLACE_SELL_INTENT_SESSION_KEY, "1");
    notifyMarketplaceModeChanged();
  } catch {
    /* ignore */
  }
}

export function clearSellIntentInSession(): void {
  try {
    sessionStorage.removeItem(MARKETPLACE_SELL_INTENT_SESSION_KEY);
    notifyMarketplaceModeChanged();
  } catch {
    /* ignore */
  }
}
