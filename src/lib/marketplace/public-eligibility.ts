import "server-only";

import { and, eq } from "drizzle-orm";

import type { Database } from "@/lib/db/client";
import { getDb } from "@/lib/db/client";
import {
  organizationMarketplaceSettings,
  properties,
} from "@/lib/db/schema";

export type PropertyPublicSnapshot = {
  status: string;
  marketplaceVisible: boolean;
  orgMarketplaceEnabled: boolean;
};

export function isPropertyPubliclyEligible(snapshot: PropertyPublicSnapshot): boolean {
  return (
    snapshot.status === "active" &&
    snapshot.marketplaceVisible &&
    snapshot.orgMarketplaceEnabled
  );
}

export async function loadPropertyPublicSnapshot(
  organizationId: string,
  propertyId: string,
  db: Database = getDb(),
): Promise<PropertyPublicSnapshot | null> {
  const [row] = await db
    .select({
      status: properties.status,
      marketplaceVisible: properties.marketplaceVisible,
      orgEnabled: organizationMarketplaceSettings.enabled,
    })
    .from(properties)
    .leftJoin(
      organizationMarketplaceSettings,
      eq(organizationMarketplaceSettings.organizationId, properties.organizationId),
    )
    .where(
      and(eq(properties.organizationId, organizationId), eq(properties.id, propertyId)),
    )
    .limit(1);

  if (!row) return null;

  return {
    status: row.status,
    marketplaceVisible: row.marketplaceVisible,
    orgMarketplaceEnabled: row.orgEnabled === true,
  };
}

export async function maybeNotifySavedSearchAlertsOnEligibilityChange(
  organizationId: string,
  propertyId: string,
  before: PropertyPublicSnapshot | null,
  after: PropertyPublicSnapshot | null,
): Promise<void> {
  if (!after || !isPropertyPubliclyEligible(after)) return;
  if (before && isPropertyPubliclyEligible(before)) return;

  const { notifyMarketplaceSavedSearchesForProperty } = await import(
    "@/lib/marketplace/saved-search-alerts"
  );
  await notifyMarketplaceSavedSearchesForProperty(organizationId, propertyId);
}
