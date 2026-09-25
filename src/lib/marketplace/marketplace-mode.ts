export type MarketplaceAccentMode = "default" | "rent" | "sale" | "auction" | "sell";

export type MarketplaceSurfaceMode = "rent" | "sale" | "auction" | "sell";

export const MARKETPLACE_SELL_INTENT_SESSION_KEY = "shtepit-marketplace-sell-intent";

export const MARKETPLACE_MODE_CHANGED_EVENT = "nexa-marketplace-mode-changed";

function notifyMarketplaceModeChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(MARKETPLACE_MODE_CHANGED_EVENT));
}

export function pathnameUsesSellSurfaceMode(pathname: string): boolean {
  return (
    pathname === "/sign-in" ||
    pathname === "/sign-up" ||
    pathname === "/organizations/new"
  );
}

export function accentModeToSurfaceMode(mode: MarketplaceAccentMode): MarketplaceSurfaceMode {
  if (mode === "sale") return "sale";
  if (mode === "auction") return "auction";
  if (mode === "sell") return "sell";
  return "rent";
}

/** Maps listing / URL transaction type to accent mode (orange default, purple for buy). */
export function transactionTypeToAccentMode(
  transactionType: string | null | undefined,
): MarketplaceAccentMode {
  if (transactionType === "sale") return "sale";
  if (transactionType === "rent") return "rent";
  return "default";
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
