import "server-only";

import { and, count, eq, sql } from "drizzle-orm";

import {
  organizationMarketplaceSettings,
  organizations,
  properties,
} from "@/lib/db/schema";
import { withMarketplacePublicRead } from "@/lib/db/tenant";

export type PublicAgencyCard = {
  organizationId: string;
  name: string;
  logo: string | null;
  showLogo: boolean;
  showName: boolean;
  publicContactEmail: string | null;
  publicContactPhone: string | null;
  activeListings: number;
};

export async function listPublicAgencies(options?: {
  city?: string;
  q?: string;
  limit?: number;
}): Promise<PublicAgencyCard[]> {
  const limit = Math.min(options?.limit ?? 48, 96);
  return withMarketplacePublicRead(async (tx) => {
    const rows = await tx
      .select({
        org: organizations,
        settings: organizationMarketplaceSettings,
        activeListings: sql<number>`count(${properties.id})::int`,
      })
      .from(organizationMarketplaceSettings)
      .innerJoin(organizations, eq(organizations.id, organizationMarketplaceSettings.organizationId))
      .leftJoin(
        properties,
        and(
          eq(properties.organizationId, organizations.id),
          eq(properties.status, "active"),
          eq(properties.marketplaceVisible, true),
          options?.city ? sql`lower(trim(${properties.city})) = lower(trim(${options.city}))` : sql`true`,
        ),
      )
      .where(eq(organizationMarketplaceSettings.enabled, true))
      .groupBy(organizations.id, organizationMarketplaceSettings.organizationId)
      .orderBy(sql`count(${properties.id}) desc`)
      .limit(limit);

    let cards: PublicAgencyCard[] = rows.map((row) => ({
      organizationId: row.org.id,
      name: row.org.name,
      logo: row.settings.showLogo ? row.org.logo : null,
      showLogo: row.settings.showLogo,
      showName: row.settings.showAgencyName,
      publicContactEmail: row.settings.publicContactEmail,
      publicContactPhone: row.settings.publicContactPhone,
      activeListings: row.activeListings,
    }));

    if (options?.q?.trim()) {
      const term = options.q.trim().toLowerCase();
      cards = cards.filter((c) => c.name.toLowerCase().includes(term));
    }

    return cards;
  });
}