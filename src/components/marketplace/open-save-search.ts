/** Client-side hook to expand and scroll to the marketplace save-search block. */
export const MARKETPLACE_OPEN_SAVE_SEARCH_EVENT = "marketplace:open-save-search";

export const MARKETPLACE_SAVE_SEARCH_SECTION_ID = "save-search";

export function openMarketplaceSaveSearch(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(MARKETPLACE_OPEN_SAVE_SEARCH_EVENT));
  const el = document.getElementById(MARKETPLACE_SAVE_SEARCH_SECTION_ID);
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.setTimeout(() => {
    el?.focus({ preventScroll: true });
  }, 400);
}
