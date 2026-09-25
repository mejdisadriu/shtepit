export const LISTING_MORPH_STORAGE_KEY = "nexa-marketplace-listing-morph";

export type ListingMorphPayload = {
  id: string;
  imageUrl: string | null;
  price: string;
  location: string;
  title: string;
};

export function storeListingMorph(payload: ListingMorphPayload) {
  try {
    sessionStorage.setItem(LISTING_MORPH_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore quota / private mode */
  }
}

export function readListingMorph(expectedId: string): ListingMorphPayload | null {
  try {
    const raw = sessionStorage.getItem(LISTING_MORPH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ListingMorphPayload;
    if (parsed.id !== expectedId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearListingMorph() {
  try {
    sessionStorage.removeItem(LISTING_MORPH_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function navigateWithListingMorph(href: string, navigate: () => void) {
  if (typeof document === "undefined" || !document.startViewTransition) {
    navigate();
    return;
  }
  document.startViewTransition(() => {
    navigate();
  });
}
