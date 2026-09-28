import "server-only";

export { runMarketplaceAiPropertySearch } from "@/lib/marketplace/ai-search/run";
export type { MarketplaceAiFinderResult, MarketplaceAiListingCard } from "@/lib/marketplace/ai-finder-types";

/** @deprecated Use runMarketplaceAiPropertySearch — kept for imports. */
export async function runMarketplaceAiFinder(
  message: string,
  signal?: AbortSignal,
) {
  const { runMarketplaceAiPropertySearch } = await import("@/lib/marketplace/ai-search/run");
  return runMarketplaceAiPropertySearch({ message, signal });
}
