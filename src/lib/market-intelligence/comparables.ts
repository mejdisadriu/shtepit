import "server-only";

import { and, eq, isNotNull, ne, sql, type SQL } from "drizzle-orm";

import {
  MIN_COMPARABLE_LISTINGS,
  normalizeLocationKey,
  comparePriceToAverage,
  type PriceInsightResult,
  type PriceInsightSegment,
  type PriceInsightSegmentData,
} from "@/lib/market-intelligence/domain";
import { organizationMarketplaceSettings, properties } from "@/lib/db/schema";
import { withMarketplacePublicRead, type AppTransaction } from "@/lib/db/tenant";

export type ComparableCriteria = {
  city: string;
  propertyType: string;
  transactionType: string;
  currency: string;
  neighborhood?: string | null;
  price?: string | number | null;
  excludePropertyId?: string | null;
};

function marketplaceEnabledJoin() {
  return and(
    eq(organizationMarketplaceSettings.organizationId, properties.organizationId),
    eq(organizationMarketplaceSettings.enabled, true),
  );
}

function cityEquals(city: string): SQL {
  const key = normalizeLocationKey(city);
  return sql`lower(trim(${properties.city})) = ${key}`;
}

function neighborhoodEquals(neighborhood: string): SQL {
  const key = normalizeLocationKey(neighborhood);
  return sql`lower(trim(${properties.neighborhood})) = ${key}`;
}

type AggregateRow = {
  sampleSize: number;
  avgPrice: string | null;
  avgPricePerSqm: string | null;
  sqmSampleSize: number;
};

async function aggregateComparables(
  tx: AppTransaction,
  criteria: ComparableCriteria,
  options: { neighborhood?: string | null },
): Promise<AggregateRow> {
  const conditions: SQL[] = [
    cityEquals(criteria.city),
    eq(properties.propertyType, criteria.propertyType),
    eq(properties.transactionType, criteria.transactionType),
    eq(properties.currency, criteria.currency),
    isNotNull(properties.price),
  ];

  if (options.neighborhood) {
    conditions.push(neighborhoodEquals(options.neighborhood));
  }

  if (criteria.excludePropertyId) {
    conditions.push(ne(properties.id, criteria.excludePropertyId));
  }

  const [row] = await tx
    .select({
      sampleSize: sql<number>`count(*)::int`,
      avgPrice: sql<string | null>`avg(${properties.price}::numeric)`,
      avgPricePerSqm: sql<string | null>`avg(
        CASE WHEN ${properties.sizeSqm}::numeric > 0
        THEN ${properties.price}::numeric / ${properties.sizeSqm}::numeric
        ELSE NULL END
      )`,
      sqmSampleSize: sql<number>`count(*) filter (where ${properties.sizeSqm}::numeric > 0)::int`,
    })
    .from(properties)
    .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
    .where(and(...conditions));

  return {
    sampleSize: row?.sampleSize ?? 0,
    avgPrice: row?.avgPrice ?? null,
    avgPricePerSqm: row?.avgPricePerSqm ?? null,
    sqmSampleSize: row?.sqmSampleSize ?? 0,
  };
}

function buildSegment(
  scope: "city" | "neighborhood",
  scopeLabel: string,
  row: AggregateRow,
  listingPrice: number | null,
): PriceInsightSegment {
  if (row.sampleSize < MIN_COMPARABLE_LISTINGS) {
    return { scope, scopeLabel, notEnoughData: true };
  }

  const avgPrice = Number(row.avgPrice);
  if (!Number.isFinite(avgPrice)) {
    return { scope, scopeLabel, notEnoughData: true };
  }

  let avgPricePerSqm: number | null = null;
  if (row.sqmSampleSize >= MIN_COMPARABLE_LISTINGS && row.avgPricePerSqm) {
    const v = Number(row.avgPricePerSqm);
    if (Number.isFinite(v)) avgPricePerSqm = v;
  }

  let comparison: PriceInsightSegmentData["comparison"] = null;
  let comparisonPercent: number | null = null;
  if (listingPrice !== null && Number.isFinite(listingPrice)) {
    const cmp = comparePriceToAverage(listingPrice, avgPrice);
    comparison = cmp.kind;
    comparisonPercent = cmp.percent;
  }

  return {
    scope,
    scopeLabel,
    sampleSize: row.sampleSize,
    avgPrice,
    avgPricePerSqm,
    sqmSampleSize: row.sqmSampleSize,
    comparison,
    comparisonPercent,
  };
}

function parseListingPrice(price: string | number | null | undefined): number | null {
  if (price === null || price === undefined || price === "") return null;
  const n = typeof price === "number" ? price : Number(price);
  return Number.isFinite(n) ? n : null;
}

export async function getPriceInsight(criteria: ComparableCriteria): Promise<PriceInsightResult> {
  const missing: string[] = [];
  if (!criteria.city?.trim()) missing.push("city");
  if (!criteria.propertyType?.trim()) missing.push("propertyType");
  if (!criteria.transactionType?.trim()) missing.push("transactionType");

  const currency = (criteria.currency ?? "EUR").trim() || "EUR";

  if (missing.length > 0) {
    return {
      ready: false,
      missingFields: missing,
      currency,
      city: null,
      neighborhood: null,
    };
  }

  const listingPrice = parseListingPrice(criteria.price);

  return withMarketplacePublicRead(async (tx) => {
    const cityRow = await aggregateComparables(tx, { ...criteria, currency }, {});
    const cityLabel = criteria.city.trim();
    const city = buildSegment("city", cityLabel, cityRow, listingPrice);

    let neighborhood: PriceInsightSegment | null = null;
    const nh = criteria.neighborhood?.trim();
    if (nh) {
      const nhRow = await aggregateComparables(tx, { ...criteria, currency }, { neighborhood: nh });
      neighborhood = buildSegment("neighborhood", nh, nhRow, listingPrice);
    }

    return {
      ready: true,
      currency,
      city,
      neighborhood,
    };
  });
}

/** Raw aggregate for org overview rows (same eligibility rules). */
export async function getComparableAggregate(
  criteria: Omit<ComparableCriteria, "price" | "excludePropertyId"> & {
    neighborhood?: string | null;
  },
): Promise<{ sampleSize: number; avgPrice: number | null; avgPricePerSqm: number | null }> {
  return withMarketplacePublicRead(async (tx) => {
    const row = await aggregateComparables(
      tx,
      { ...criteria, price: null, excludePropertyId: null },
      { neighborhood: criteria.neighborhood ?? null },
    );
    if (row.sampleSize < MIN_COMPARABLE_LISTINGS) {
      return { sampleSize: row.sampleSize, avgPrice: null, avgPricePerSqm: null };
    }
    const avgPrice = row.avgPrice ? Number(row.avgPrice) : null;
    let avgPricePerSqm: number | null = null;
    if (row.sqmSampleSize >= MIN_COMPARABLE_LISTINGS && row.avgPricePerSqm) {
      avgPricePerSqm = Number(row.avgPricePerSqm);
    }
    return {
      sampleSize: row.sampleSize,
      avgPrice: Number.isFinite(avgPrice!) ? avgPrice : null,
      avgPricePerSqm: avgPricePerSqm !== null && Number.isFinite(avgPricePerSqm) ? avgPricePerSqm : null,
    };
  });
}
