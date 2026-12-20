import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  GUEST_LISTINGS_ORG_ID,
  GUEST_LISTINGS_ORG_NAME,
  GUEST_LISTINGS_ORG_SLUG,
} from "@/lib/properties/guest-listings-config";
import {
  memberships,
  organizationMarketplaceSettings,
  organizations,
} from "@/lib/db/schema";

let ensured = false;

/** Ensures the platform org used for no-login listing submissions exists. */
export async function ensureGuestListingsOrganization(): Promise<{
  id: string;
  slug: string;
}> {
  if (ensured) {
    return { id: GUEST_LISTINGS_ORG_ID, slug: GUEST_LISTINGS_ORG_SLUG };
  }

  const db = getDb();

  const [existing] = await db
    .select({ id: organizations.id, slug: organizations.slug })
    .from(organizations)
    .where(eq(organizations.id, GUEST_LISTINGS_ORG_ID))
    .limit(1);

  if (!existing) {
    await db.insert(organizations).values({
      id: GUEST_LISTINGS_ORG_ID,
      name: GUEST_LISTINGS_ORG_NAME,
      slug: GUEST_LISTINGS_ORG_SLUG,
      metadata: JSON.stringify({ kind: "guest-listings-pool" }),
    });

    await db.insert(organizationMarketplaceSettings).values({
      organizationId: GUEST_LISTINGS_ORG_ID,
      enabled: true,
      showAgencyName: false,
      showLogo: false,
    });
  } else {
    await db
      .update(organizationMarketplaceSettings)
      .set({ enabled: true, showAgencyName: false, showLogo: false })
      .where(eq(organizationMarketplaceSettings.organizationId, GUEST_LISTINGS_ORG_ID));
  }

  ensured = true;
  return { id: GUEST_LISTINGS_ORG_ID, slug: GUEST_LISTINGS_ORG_SLUG };
}

export async function ensureGuestListingsMembership(
  userId: string,
): Promise<void> {
  await ensureGuestListingsOrganization();
  const db = getDb();
  const membershipId = `mem_guest_${userId}`;

  const [existing] = await db
    .select({ id: memberships.id })
    .from(memberships)
    .where(eq(memberships.id, membershipId))
    .limit(1);

  if (existing) return;

  await db.insert(memberships).values({
    id: membershipId,
    organizationId: GUEST_LISTINGS_ORG_ID,
    userId,
    role: "agent",
  });
}
