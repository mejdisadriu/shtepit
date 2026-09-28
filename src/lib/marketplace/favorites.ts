export const MARKETPLACE_FAVORITES_STORAGE_KEY = "nexa-marketplace-favorite-listings";

export const MARKETPLACE_FAVORITES_CHANGED_EVENT = "nexa-marketplace-favorites-changed";

function notifyFavoritesChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(MARKETPLACE_FAVORITES_CHANGED_EVENT));
}

export function readFavoriteListingIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MARKETPLACE_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string" && id.length > 0);
  } catch {
    return [];
  }
}

export function writeFavoriteListingIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const unique = [...new Set(ids)];
    window.localStorage.setItem(MARKETPLACE_FAVORITES_STORAGE_KEY, JSON.stringify(unique));
    notifyFavoritesChanged();
  } catch {
    /* ignore quota */
  }
}

export function isListingFavorited(listingId: string, ids?: string[]): boolean {
  const set = ids ?? readFavoriteListingIds();
  return set.includes(listingId);
}

export function toggleFavoriteListingId(listingId: string): boolean {
  const ids = readFavoriteListingIds();
  const index = ids.indexOf(listingId);
  if (index >= 0) {
    ids.splice(index, 1);
    writeFavoriteListingIds(ids);
    return false;
  }
  ids.unshift(listingId);
  writeFavoriteListingIds(ids);
  return true;
}
