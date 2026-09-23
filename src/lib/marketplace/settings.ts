import "server-only";

import { eq } from "drizzle-orm";

import { organizationMarketplaceSettings } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import type { marketplaceSettingsSchema } from "@/lib/validation/marketplace";
import type { z } from "zod";

type SettingsInput = z.infer<typeof marketplaceSettingsSchema>;

export type MarketplaceSettings = {
  enabled: boolean;
  publicContactEmail: string | null;
  publicContactPhone: string | null;
  showAgencyName: boolean;
  showLogo: boolean;
};

export async function getMarketplaceSettings(
  organizationId: string,
): Promise<MarketplaceSettings> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select()
      .from(organizationMarketplaceSettings)
      .where(eq(organizationMarketplaceSettings.organizationId, organizationId))
      .limit(1);

    if (!row) {
      return {
        enabled: false,
        publicContactEmail: null,
        publicContactPhone: null,
        showAgencyName: true,
        showLogo: true,
      };
    }

    return {
      enabled: row.enabled,
      publicContactEmail: row.publicContactEmail,
      publicContactPhone: row.publicContactPhone,
      showAgencyName: row.showAgencyName,
      showLogo: row.showLogo,
    };
  });
}

export async function upsertMarketplaceSettings(
  organizationId: string,
  data: SettingsInput,
): Promise<void> {
  const previous = await getMarketplaceSettings(organizationId);

  await withOrgContext(organizationId, async (tx) => {
    await tx
      .insert(organizationMarketplaceSettings)
      .values({
        organizationId,
        enabled: data.enabled,
        publicContactEmail: data.publicContactEmail,
        publicContactPhone: data.publicContactPhone,
        showAgencyName: data.showAgencyName ?? true,
        showLogo: data.showLogo ?? true,
      })
      .onConflictDoUpdate({
        target: organizationMarketplaceSettings.organizationId,
        set: {
          enabled: data.enabled,
          publicContactEmail: data.publicContactEmail,
          publicContactPhone: data.publicContactPhone,
          showAgencyName: data.showAgencyName ?? true,
          showLogo: data.showLogo ?? true,
        },
      });
  });

  if (data.enabled && !previous.enabled) {
    const { notifySavedSearchesForNewlyEligibleOrgProperties } = await import(
      "@/lib/marketplace/saved-search-alerts"
    );
    await notifySavedSearchesForNewlyEligibleOrgProperties(organizationId);
  }
}
