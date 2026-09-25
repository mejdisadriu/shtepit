/**
 * Market pricing insights — client-safe constants and helpers.
 */

export const MIN_COMPARABLE_LISTINGS = 3;

/** Within this band of the average counts as "in line with market average". */
export const IN_LINE_BAND_PERCENT = 5;

export type PriceComparisonKind = "above" | "below" | "inline";

export type PriceInsightSegmentData = {
  scope: "city" | "neighborhood";
  scopeLabel: string;
  sampleSize: number;
  avgPrice: number;
  avgPricePerSqm: number | null;
  sqmSampleSize: number;
  comparison: PriceComparisonKind | null;
  comparisonPercent: number | null;
};

export type PriceInsightSegment =
  | PriceInsightSegmentData
  | { scope: "city" | "neighborhood"; scopeLabel: string; notEnoughData: true };

export type PriceInsightResult = {
  ready: boolean;
  missingFields?: string[];
  currency: string;
  city: PriceInsightSegment | null;
  neighborhood: PriceInsightSegment | null;
};

export function normalizeLocationKey(value: string): string {
  return value.trim().toLowerCase();
}

export function comparePriceToAverage(
  price: number,
  average: number,
): { kind: PriceComparisonKind; percent: number } {
  if (!Number.isFinite(price) || !Number.isFinite(average) || average === 0) {
    return { kind: "inline", percent: 0 };
  }
  const percent = ((price - average) / average) * 100;
  if (Math.abs(percent) <= IN_LINE_BAND_PERCENT) {
    return { kind: "inline", percent };
  }
  return { kind: percent > 0 ? "above" : "below", percent: Math.abs(percent) };
}

export function formatComparisonLabel(kind: PriceComparisonKind, percent: number): string {
  if (kind === "inline") return "In line with market average";
  const rounded = Math.round(percent);
  return kind === "above"
    ? `${rounded}% above average`
    : `${rounded}% below average`;
}

export type OrgMarketOverviewRow = {
  city: string;
  neighborhood: string | null;
  propertyType: string;
  transactionType: string;
  currency: string;
  sampleSize: number;
  avgPrice: number | null;
  avgPricePerSqm: number | null;
  notEnoughData: boolean;
};
