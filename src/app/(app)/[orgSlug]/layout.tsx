import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "@/components/shell/app-shell";
import {
  filterAgencyOrganizations,
  hasPrivateSellerAccess,
} from "@/lib/auth/account-routing";
import { getAccountKindForUser } from "@/lib/auth/account-kind";
import { listUserOrganizations, requireOrg } from "@/lib/authz/guards";
import { GUEST_LISTINGS_ORG_SLUG } from "@/lib/properties/guest-listings-config";
import { countUnreadNotifications } from "@/lib/notifications/service";
import { isAuthConfigured } from "@/lib/config/integrations";

// Every page below this depends on the signed-in user and their membership.
export const dynamic = "force-dynamic";

/**
 * Authenticated shell.
 *
 * Authorization happens here, on the server, before any child renders. The
 * slug in the URL is untrusted until requireOrg resolves it to a membership
 * row for the signed-in user.
 */
export default async function OrganizationLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  if (!isAuthConfigured()) redirect("/");

  const { orgSlug } = await params;
  if (orgSlug === GUEST_LISTINGS_ORG_SLUG) {
    redirect("/account");
  }

  const context = await requireOrg(orgSlug);
  const accountKind = await getAccountKindForUser(context.user.id);
  if (accountKind === "private") {
    redirect("/account");
  }
  const allOrganizations = await listUserOrganizations(context.user.id);
  const organizations = filterAgencyOrganizations(allOrganizations);
  const showShtepitListingsLink = hasPrivateSellerAccess(allOrganizations);
  const initialUnreadCount = await countUnreadNotifications(
    context.organization.id,
    context.user.id,
  );

  return (
    <AppShell
      context={{
        user: context.user,
        organization: context.organization,
        organizations,
        role: context.role,
        initialUnreadCount,
        showShtepitListingsLink,
      }}
    >
      {children}
    </AppShell>
  );
}
