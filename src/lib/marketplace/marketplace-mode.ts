export type MarketplaceAccentMode = "default" | "rent" | "sale" | "auction";

/** DOM `data-marketplace-mode` value for surface tinting (rent | sale | auction). */
export function accentModeToSurfaceMode(mode: MarketplaceAccentMode): "rent" | "sale" | "auction" {
  if (mode === "sale") return "sale";
  if (mode === "auction") return "auction";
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
