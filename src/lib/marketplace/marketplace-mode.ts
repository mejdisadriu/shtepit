export type MarketplaceAccentMode = "default" | "rent" | "sale";

/** Maps listing / URL transaction type to accent mode (orange default, purple for buy). */
export function transactionTypeToAccentMode(
  transactionType: string | null | undefined,
): MarketplaceAccentMode {
  if (transactionType === "sale") return "sale";
  if (transactionType === "rent") return "rent";
  return "default";
}
