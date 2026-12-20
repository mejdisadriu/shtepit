const STORAGE_KEY = "shtepit-recently-viewed-listings";
const MAX_ITEMS = 12;

export type RecentlyViewedEntry = {
  id: string;
  viewedAt: number;
};

export function readRecentlyViewedIds(): string[] {
  return readRecentlyViewedEntries()
    .sort((a, b) => (b.viewedAt ?? 0) - (a.viewedAt ?? 0))
    .map((e) => e.id)
    .slice(0, MAX_ITEMS);
}

function readRecentlyViewedEntries(): RecentlyViewedEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentlyViewedEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => typeof e?.id === "string");
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(propertyId: string): void {
  if (typeof window === "undefined" || !propertyId) return;
  try {
    const existing = readRecentlyViewedEntries().filter((e) => e.id !== propertyId);
    const next: RecentlyViewedEntry[] = [
      { id: propertyId, viewedAt: Date.now() },
      ...existing,
    ].slice(0, MAX_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota / private mode */
  }
}