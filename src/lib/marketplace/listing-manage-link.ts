import "server-only";

import { eq } from "drizzle-orm";

import { listUserOrganizations } from "@/lib/authz/guards";
import {
  filterAgencyOrganizations,
  isGuestListingsOrganization,
} from "@/lib/auth/account-routing";
import { getDb } from "@/lib/db/client";
import { organizations } from "@/lib/db/schema";
import { GUEST_LISTINGS_ORG_ID } from "@/lib/properties/guest-listings-config";

export type ListingManageLink = {
  editHref: string;
  label: "account" | "agency";
};

export async function resolveListingManageLink(input: {
  userId: string;
  propertyId: string;
  organizationId: string;
  createdById: string | null;
}): Promise<ListingManageLink | null> {
  if (input.organizationId === GUEST_LISTINGS_ORG_ID) {
    if (input.createdById !== input.userId) return null;
    return {
      editHref: `/account/properties/${input.propertyId}/edit`,
      label: "account",
    };
  }

  const orgs = await listUserOrganizations(input.userId);
  const agencies = filterAgencyOrganizations(orgs);
  const membership = agencies.find((o) => o.id === input.organizationId);
  if (!membership) return null;

  const [org] = await getDb()
    .select({ slug: organizations.slug })
    .from(organizations)
    .where(eq(organizations.id, input.organizationId))
    .limit(1);
  if (!org) return null;

  return {
    editHref: `/${org.slug}/properties/${input.propertyId}`,
    label: "agency",
  };
}

export function userHasGuestPoolAccess(
  orgs: Awaited<ReturnType<typeof listUserOrganizations>>,
): boolean {
  return orgs.some((o) => isGuestListingsOrganization(o));
}
