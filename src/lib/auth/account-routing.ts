import "server-only";

import {
  GUEST_LISTINGS_ORG_ID,
  GUEST_LISTINGS_ORG_SLUG,
} from "@/lib/properties/guest-listings-config";
import type { OrganizationSummary } from "@/lib/authz/guards";
import { listUserOrganizations } from "@/lib/authz/guards";
import { getAccountKindForUser } from "@/lib/auth/account-kind";
import { ensurePrivateSellerRouting } from "@/lib/auth/private-seller-routing";

export type OrganizationRow = OrganizationSummary & {
  role?: string;
  metadata?: string | null;
};

export function isGuestListingsOrganization(
  org: Pick<OrganizationRow, "id" | "slug"> & { metadata?: string | null },
): boolean {
  if (org.id === GUEST_LISTINGS_ORG_ID || org.slug === GUEST_LISTINGS_ORG_SLUG) {
    return true;
  }
  if (!org.metadata) return false;
  try {
    const parsed = JSON.parse(org.metadata) as { kind?: string };
    return parsed.kind === "guest-listings-pool";
  } catch {
    return false;
  }
}

export function filterAgencyOrganizations<T extends OrganizationSummary>(
  orgs: T[],
): T[] {
  return orgs.filter((org) => !isGuestListingsOrganization(org));
}

export function hasPrivateSellerAccess(orgs: OrganizationSummary[]): boolean {
  return orgs.some((org) => isGuestListingsOrganization(org));
}

/** Where marketplace header / post-login should send the user. */
export async function resolveSignedInHomePath(userId: string): Promise<string> {
  await ensurePrivateSellerRouting(userId);

  const kind = await getAccountKindForUser(userId);
  const orgs = await listUserOrganizations(userId);
  const agencies = filterAgencyOrganizations(orgs);

  if (kind === "private") {
    return ACCOUNT_HOME;
  }
  if (kind === "agency") {
    if (agencies.length === 0) {
      return hasPrivateSellerAccess(orgs) ? ACCOUNT_HOME : "/organizations/new";
    }
    return "/agency";
  }

  if (agencies.length === 0) {
    return ACCOUNT_HOME;
  }
  return "/agency";
}

export const ACCOUNT_HOME = "/account";
