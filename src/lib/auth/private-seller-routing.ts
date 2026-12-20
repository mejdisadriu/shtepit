import "server-only";

import {
  filterAgencyOrganizations,
  hasPrivateSellerAccess,
} from "@/lib/auth/account-routing";
import { getAccountKindForUser, setAccountKindForUser } from "@/lib/auth/account-kind";
import { listUserOrganizations } from "@/lib/authz/guards";
import { ensureGuestListingsMembership } from "@/lib/properties/guest-listings-org";

/** True when the user has no real agency org (only the guest listings pool, or none yet). */
export async function isPrivateSellerOnlyUser(userId: string): Promise<boolean> {
  const orgs = await listUserOrganizations(userId);
  const agencies = filterAgencyOrganizations(orgs);
  if (agencies.length > 0) return false;
  const kind = await getAccountKindForUser(userId);
  if (kind === "agency") return false;
  return true;
}

/**
 * Ensures guest-pool membership and marks account as private when the user is not
 * an agency signup (including legacy rows with null account_kind).
 */
export async function ensurePrivateSellerRouting(userId: string): Promise<void> {
  const orgs = await listUserOrganizations(userId);
  const agencies = filterAgencyOrganizations(orgs);
  if (agencies.length > 0) return;

  const kind = await getAccountKindForUser(userId);

  if (kind === "agency") {
    if (hasPrivateSellerAccess(orgs)) {
      await setAccountKindForUser(userId, "private");
    }
    return;
  }

  await ensureGuestListingsMembership(userId);
  if (kind !== "private") {
    await setAccountKindForUser(userId, "private");
  }
}
