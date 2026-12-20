import "server-only";

import { and, count, eq, gte, sql } from "drizzle-orm";

import {
  organizationMarketplaceSettings,
  properties,
  marketplacePriceSnapshots,
} from "@/lib/db/schema";
import { withMarketplacePublicRead, type AppTransaction } from "@/lib/db/tenant";
import { sqlCityMatches } from "@/lib/geo/kosovo-cities";
import { MIN_COMPARABLE_LISTINGS } from "@/lib/market-intelligence/domain";

function marketplaceEnabledJoin() {
  return and(
    eq(organizationMarketplaceSettings.organizationId, properties.organizationId),
    eq(organizationMarketplaceSettings.enabled, true),
  );
}

export type MarketSegmentStats = {
  sampleSize: number;
  avgPrice: number | null;
  avgPricePerSqm: number | null;
  sqmSampleSize: number;
  transactionType: string;
  propertyType: string | null;
  city: string | null;
  neighborhood: string | null;
};

export type MarketTrendPoint = {
  month: string;
  sampleSize: number;
  avgPricePerSqm: number | null;
};

export type PublicMarketOverview = {
  totalActiveListings: number;
  totalAgencies: number;
  saleCount: number;
  rentCount: number;
  segments: MarketSegmentStats[];
  disclaimer: string;
};

export async function getPublicMarketOverview(options?: {
  city?: string;
  transactionType?: "sale" | "rent";
}): Promise<PublicMarketOverview> {
  return withMarketplacePublicRead(async (tx) => {
    const base = [marketplaceEnabledJoin()];
    if (options?.city) {
      base.push(sqlCityMatches(properties.city, options.city));
    }
    if (options?.transactionType) {
      base.push(eq(properties.transactionType, options.transactionType));
    }
    const where = and(...base);

    const [listingRow] = await tx.select({ value: count() }).from(properties).innerJoin(
      organizationMarketplaceSettings,
      marketplaceEnabledJoin(),
    ).where(where);

    const [saleRow] = await tx
      .select({ value: count() })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(and(where, eq(properties.transactionType, "sale")));

    const [rentRow] = await tx
      .select({ value: count() })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(and(where, eq(properties.transactionType, "rent")));

    const [agencyRow] = await tx
      .select({ value: sql<number>`count(distinct ${properties.organizationId})::int` })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(where);

    const segmentRows = await tx
      .select({
        sampleSize: sql<number>`count(*)::int`,
        avgPrice: sql<string | null>`avg(${properties.price}::numeric)`,
        avgPricePerSqm: sql<string | null>`avg(
          CASE WHEN ${properties.sizeSqm}::numeric > 0
          THEN ${properties.price}::numeric / ${properties.sizeSqm}::numeric
          ELSE NULL END
        )`,
        sqmSampleSize: sql<number>`count(*) filter (where ${properties.sizeSqm}::numeric > 0)::int`,
        transactionType: properties.transactionType,
        propertyType: properties.propertyType,
        city: properties.city,
        neighborhood: properties.neighborhood,
      })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(where)
      .groupBy(
        properties.transactionType,
        properties.propertyType,
        properties.city,
        properties.neighborhood,
      )
      .having(sql`count(*) >= ${MIN_COMPARABLE_LISTINGS}`)
      .orderBy(sql`count(*) desc`)
      .limit(24);

    const segments: MarketSegmentStats[] = segmentRows.map((row) => ({
      sampleSize: row.sampleSize,
      avgPrice: row.avgPrice != null ? Number(row.avgPrice) : null,
      avgPricePerSqm: row.avgPricePerSqm != null ? Number(row.avgPricePerSqm) : null,
      sqmSampleSize: row.sqmSampleSize,
      transactionType: row.transactionType,
      propertyType: row.propertyType,
      city: row.city,
      neighborhood: row.neighborhood,
    }));

    const disclaimer =
      "All figures are asking prices from active Shtëpit listings, not verified sale or rental transactions. Segments with fewer than three listings are hidden.";

    return {
      totalActiveListings: Number(listingRow?.value ?? 0),
      totalAgencies: Number(agencyRow?.value ?? 0),
      saleCount: Number(saleRow?.value ?? 0),
      rentCount: Number(rentRow?.value ?? 0),
      segments,
      disclaimer,
    };
  });
}

export async function getCityMarketSnapshot(city: string): Promise<{
  city: string;
  overview: PublicMarketOverview;
  trends: MarketTrendPoint[];
}> {
  const overview = await getPublicMarketOverview({ city });
  const trends = await getMarketTrendsForCity(city);
  return { city, overview, trends };
}

async function getMarketTrendsForCity(city: string): Promise<MarketTrendPoint[]> {
  const since = new Date();
  since.setMonth(since.getMonth() - 12);

  return withMarketplacePublicRead(async (tx) => {
    const rows = await tx
      .select({
        month: sql<string>`to_char(date_trunc('month', ${marketplacePriceSnapshots.capturedAt}), 'YYYY-MM')`,
        sampleSize: sql<number>`count(*)::int`,
        avgPricePerSqm: sql<string | null>`avg(
          CASE WHEN ${marketplacePriceSnapshots.sizeSqm}::numeric > 0
          THEN ${marketplacePriceSnapshots.price}::numeric / ${marketplacePriceSnapshots.sizeSqm}::numeric
          ELSE NULL END
        )`,
      })
      .from(marketplacePriceSnapshots)
      .where(
        and(
          sql`lower(trim(${marketplacePriceSnapshots.city})) = lower(trim(${city}))`,
          gte(marketplacePriceSnapshots.capturedAt, since),
        ),
      )
      .groupBy(sql`date_trunc('month', ${marketplacePriceSnapshots.capturedAt})`)
      .orderBy(sql`date_trunc('month', ${marketplacePriceSnapshots.capturedAt})`);

    return rows
      .filter((r) => r.sampleSize >= MIN_COMPARABLE_LISTINGS)
      .map((r) => ({
        month: r.month,
        sampleSize: r.sampleSize,
        avgPricePerSqm: r.avgPricePerSqm != null ? Number(r.avgPricePerSqm) : null,
      }));
  });
}

export async function getCityListingCounts(
  tx: AppTransaction,
): Promise<{ city: string; listingCount: number }[]> {
  const rows = await tx
    .select({
      city: properties.city,
      listingCount: sql<number>`count(*)::int`,
    })
    .from(properties)
    .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
    .where(sql`${properties.city} is not null and trim(${properties.city}) <> ''`)
    .groupBy(properties.city)
    .orderBy(sql`count(*) desc`)
    .limit(40);

  return rows
    .filter((r): r is { city: string; listingCount: number } => Boolean(r.city))
    .map((r) => ({ city: r.city!, listingCount: r.listingCount }));
}