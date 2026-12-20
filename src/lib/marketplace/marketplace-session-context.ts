import "server-only";

import {
  filterAgencyOrganizations,
  hasPrivateSellerAccess,
} from "@/lib/auth/account-routing";
import { getAccountKindForUser } from "@/lib/auth/account-kind";
import { getSession } from "@/lib/auth/session";
import { listUserOrganizations } from "@/lib/authz/guards";
import { ensurePrivateSellerRouting } from "@/lib/auth/private-seller-routing";

export type MarketplaceSessionContext = {
  user: { name: string; email: string };
  showAccount: boolean;
  showAgency: boolean;
  accountHref: "/account";
  agencyHref: string | null;
};

export async function getMarketplaceSessionContext(): Promise<MarketplaceSessionContext | null> {
  const session = await getSession();
  if (!session) return null;

  await ensurePrivateSellerRouting(session.user.id);

  const orgs = await listUserOrganizations(session.user.id);
  const agencies = filterAgencyOrganizations(orgs);
  const kind = await getAccountKindForUser(session.user.id);
  const showAccount =
    kind === "private" || hasPrivateSellerAccess(orgs) || kind === null;
  const showAgency = agencies.length > 0 && kind !== "private";

  return {
    user: {
      name: session.user.name?.trim() || session.user.email,
      email: session.user.email,
    },
    showAccount,
    showAgency,
    accountHref: "/account",
    agencyHref: showAgency ? "/agency" : null,
  };
}
