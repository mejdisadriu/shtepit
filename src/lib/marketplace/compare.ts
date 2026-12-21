export const MARKETPLACE_COMPARE_STORAGE_KEY = "shtepit-compare-ids";

export const MARKETPLACE_COMPARE_CHANGED_EVENT = "shtepit-compare-changed";

export const MARKETPLACE_COMPARE_MAX_ITEMS = 4;

function notifyCompareChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(MARKETPLACE_COMPARE_CHANGED_EVENT));
}

export function readCompareListingIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MARKETPLACE_COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string" && id.length > 0);
  } catch {
    return [];
  }
}

export function writeCompareListingIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const unique = [...new Set(ids)].slice(-MARKETPLACE_COMPARE_MAX_ITEMS);
    window.localStorage.setItem(MARKETPLACE_COMPARE_STORAGE_KEY, JSON.stringify(unique));
    notifyCompareChanged();
  } catch {
    /* ignore quota */
  }
}