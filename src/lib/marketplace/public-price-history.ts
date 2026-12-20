import "server-only";

import { and, desc, eq } from "drizzle-orm";

import { propertyActivities } from "@/lib/db/schema";
import { withMarketplacePublicRead } from "@/lib/db/tenant";

export type PublicPriceHistoryEntry = {
  occurredAt: Date;
  previousPrice: string | null;
  newPrice: string | null;
  percentChange: number | null;
};

export async function getPublicPriceHistoryForListing(
  organizationId: string,
  propertyId: string,
): Promise<PublicPriceHistoryEntry[]> {
  return withMarketplacePublicRead(async (tx) => {
    const rows = await tx
      .select({
        occurredAt: propertyActivities.occurredAt,
        metadata: propertyActivities.metadata,
      })
      .from(propertyActivities)
      .where(
        and(
          eq(propertyActivities.organizationId, organizationId),
          eq(propertyActivities.propertyId, propertyId),
          eq(propertyActivities.type, "price_changed"),
        ),
      )
      .orderBy(desc(propertyActivities.occurredAt))
      .limit(20);

    return rows.map((row) => {
      const meta = row.metadata as { from?: string | number; to?: string | number };
      const from = meta.from != null ? String(meta.from) : null;
      const to = meta.to != null ? String(meta.to) : null;
      const prev = from != null ? Number(from) : NaN;
      const next = to != null ? Number(to) : NaN;
      let percentChange: number | null = null;
      if (Number.isFinite(prev) && Number.isFinite(next) && prev > 0) {
        percentChange = Math.round(((next - prev) / prev) * 1000) / 10;
      }
      return {
        occurredAt: row.occurredAt,
        previousPrice: from,
        newPrice: to,
        percentChange,
      };
    });
  });
}