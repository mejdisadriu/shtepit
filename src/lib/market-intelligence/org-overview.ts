import "server-only";

import { and, eq, isNotNull, ne } from "drizzle-orm";

import { getComparableAggregate } from "@/lib/market-intelligence/comparables";
import {
  MIN_COMPARABLE_LISTINGS,
  type OrgMarketOverviewRow,
} from "@/lib/market-intelligence/domain";
import { properties } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";

export async function getOrgMarketOverview(organizationId: string): Promise<OrgMarketOverviewRow[]> {
  const segments = await withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .selectDistinct({
        city: properties.city,
        neighborhood: properties.neighborhood,
        propertyType: properties.propertyType,
        transactionType: properties.transactionType,
        currency: properties.currency,
      })
      .from(properties)
      .where(
        and(
          eq(properties.organizationId, organizationId),
          eq(properties.status, "active"),
          isNotNull(properties.city),
          ne(properties.city, ""),
          isNotNull(properties.propertyType),
        ),
      );

    return rows.filter(
      (r) =>
        r.city?.trim() &&
        r.propertyType?.trim() &&
        r.transactionType?.trim() &&
        r.currency?.trim(),
    );
  });

  const out: OrgMarketOverviewRow[] = [];

  const seenCityKeys = new Set<string>();

  for (const seg of segments) {
    const city = seg.city!.trim();
    const neighborhood = seg.neighborhood?.trim() || null;
    const cityKey = `${city}|${seg.propertyType}|${seg.transactionType}|${seg.currency}`;

    if (!seenCityKeys.has(cityKey)) {
      seenCityKeys.add(cityKey);
      const cityAgg = await getComparableAggregate({
        city,
        propertyType: seg.propertyType!,
        transactionType: seg.transactionType,
        currency: seg.currency,
      });

      out.push({
        city,
        neighborhood: null,
        propertyType: seg.propertyType!,
        transactionType: seg.transactionType,
        currency: seg.currency,
        sampleSize: cityAgg.sampleSize,
        avgPrice: cityAgg.avgPrice,
        avgPricePerSqm: cityAgg.avgPricePerSqm,
        notEnoughData: cityAgg.sampleSize < MIN_COMPARABLE_LISTINGS,
      });
    }

    if (neighborhood) {
      const nhAgg = await getComparableAggregate({
        city,
        neighborhood,
        propertyType: seg.propertyType!,
        transactionType: seg.transactionType,
        currency: seg.currency,
      });

      out.push({
        city,
        neighborhood,
        propertyType: seg.propertyType!,
        transactionType: seg.transactionType,
        currency: seg.currency,
        sampleSize: nhAgg.sampleSize,
        avgPrice: nhAgg.avgPrice,
        avgPricePerSqm: nhAgg.avgPricePerSqm,
        notEnoughData: nhAgg.sampleSize < MIN_COMPARABLE_LISTINGS,
      });
    }
  }

  out.sort((a, b) => {
    const cityCmp = a.city.localeCompare(b.city);
    if (cityCmp !== 0) return cityCmp;
    const nhA = a.neighborhood ?? "";
    const nhB = b.neighborhood ?? "";
    return nhA.localeCompare(nhB);
  });

  return out;
}
