import "server-only";

import { and, eq } from "drizzle-orm";

import { env } from "@/lib/config/env";
import type { Database } from "@/lib/db/client";
import { getDb } from "@/lib/db/client";
import {
  organizationMarketplaceSettings,
  organizations,
  properties,
} from "@/lib/db/schema";

export type PropertyPublicSnapshot = {
  status: string;
  marketplaceVisible: boolean;
  orgMarketplaceEnabled: boolean;
  listingModerationStatus: string;
  agencyStatus: string;
};

export function isPropertyPubliclyEligible(snapshot: PropertyPublicSnapshot): boolean {
  return (
    snapshot.status === "active" &&
    snapshot.marketplaceVisible &&
    snapshot.orgMarketplaceEnabled &&
    snapshot.listingModerationStatus === "approved" &&
    snapshot.agencyStatus === "active"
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
      listingModerationStatus: properties.listingModerationStatus,
      orgEnabled: organizationMarketplaceSettings.enabled,
      agencyStatus: organizations.agencyStatus,
    })
    .from(properties)
    .leftJoin(organizations, eq(organizations.id, properties.organizationId))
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
    listingModerationStatus: row.listingModerationStatus,
    agencyStatus: row.agencyStatus ?? "active",
  };
}

export async function maybeNotifySavedSearchAlertsOnEligibilityChange(
  organizationId: string,
  propertyId: string,
  before: PropertyPublicSnapshot | null,
  after: PropertyPublicSnapshot | null,
  dbOverride?: Database,
): Promise<void> {
  console.log("========== NEXA_ALERT_TRACE maybeNotify ENTER ==========", {
    organizationId,
    propertyId,
    before,
    after,
  });

  if (!after || !isPropertyPubliclyEligible(after)) {
    console.log("========== NEXA_ALERT_TRACE maybeNotify SKIP (after not eligible) ==========", {
      after,
    });
    return;
  }
  if (before && isPropertyPubliclyEligible(before)) {
    console.log("========== NEXA_ALERT_TRACE maybeNotify SKIP (already eligible) ==========", {
      before,
    });
    return;
  }

  const { notifyMarketplaceSavedSearchesForProperty } = await import(
    "@/lib/marketplace/saved-search-alerts"
  );
  const sent = await notifyMarketplaceSavedSearchesForProperty(
    organizationId,
    propertyId,
    dbOverride,
  );
  console.log("========== NEXA_ALERT_TRACE maybeNotify DONE ==========", { sent });

  const { notifyCrmClientMatchAlertsForProperty } = await import(
    "@/lib/notifications/crm-client-match-alerts"
  );
  const crmSent = await notifyCrmClientMatchAlertsForProperty(
    organizationId,
    propertyId,
    dbOverride,
  );
  if (crmSent > 0 && env().NODE_ENV === "development") {
    console.info("[crm-client-match-alerts] sent", { organizationId, propertyId, crmSent });
  }
}
