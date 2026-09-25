"use server";

import { requireOrg } from "@/lib/authz/guards";
import { getPriceInsight, type ComparableCriteria } from "@/lib/market-intelligence/comparables";
import type { PriceInsightResult } from "@/lib/market-intelligence/domain";

export async function fetchPriceInsightAction(
  orgSlug: string,
  input: {
    city: string;
    propertyType: string;
    transactionType: string;
    currency: string;
    neighborhood?: string;
    price?: string;
    excludePropertyId?: string;
  },
): Promise<PriceInsightResult> {
  await requireOrg(orgSlug, "property:read");

  const criteria: ComparableCriteria = {
    city: input.city ?? "",
    propertyType: input.propertyType ?? "",
    transactionType: input.transactionType ?? "",
    currency: input.currency ?? "EUR",
    neighborhood: input.neighborhood ?? null,
    price: input.price ?? null,
    excludePropertyId: input.excludePropertyId ?? null,
  };

  return getPriceInsight(criteria);
}
