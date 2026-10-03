import "server-only";

import { redirect } from "next/navigation";

import { getSession, requireUser, type SessionUser } from "@/lib/auth/session";
import { getOrgContext, type OrgContext } from "@/lib/authz/guards";
import {
  GUEST_LISTINGS_ORG_ID,
  GUEST_LISTINGS_ORG_SLUG,
} from "@/lib/properties/guest-listings-config";
import { ensureGuestListingsMembership } from "@/lib/properties/guest-listings-org";
import { ForbiddenError } from "@/lib/errors";

export type PrivateSellerContext = {
  user: SessionUser;
  organizationId: string;
  orgSlug: string;
};

export async function getPrivateSellerContext(): Promise<PrivateSellerContext | null> {
  const session = await getSession();
  if (!session) return null;

  const ctx = await getOrgContext(GUEST_LISTINGS_ORG_SLUG);
  if (!ctx) return null;

  return {
    user: session.user,
    organizationId: GUEST_LISTINGS_ORG_ID,
    orgSlug: GUEST_LISTINGS_ORG_SLUG,
  };
}

export async function requirePrivateSeller(next = "/account"): Promise<PrivateSellerContext> {
  const session = await requireUser(next);
  let ctx = await getOrgContext(GUEST_LISTINGS_ORG_SLUG);
  if (!ctx) {
    await ensureGuestListingsMembership(session.id);
    ctx = await getOrgContext(GUEST_LISTINGS_ORG_SLUG);
  }
  if (!ctx) {
    throw new ForbiddenError("Private seller workspace is not available for this account.");
  }
  return {
    user: ctx.user,
    organizationId: ctx.organization.id,
    orgSlug: ctx.organization.slug,
  };
}

export function privateSellerOrgContext(ctx: PrivateSellerContext): OrgContext {
  return {
    user: ctx.user,
    organization: {
      id: ctx.organizationId,
      name: "Shtëpit",
      slug: ctx.orgSlug,
      logo: null,
    },
    role: "agent",
    membershipId: `mem_guest_${ctx.user.id}`,
  };
}

export async function requirePrivateSellerOrRedirect(): Promise<PrivateSellerContext> {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=%2Faccount");
  let ctx = await getOrgContext(GUEST_LISTINGS_ORG_SLUG);
  if (!ctx) {
    await ensureGuestListingsMembership(session.user.id);
    ctx = await getOrgContext(GUEST_LISTINGS_ORG_SLUG);
  }
  if (!ctx) redirect("/list-property");
  return {
    user: ctx.user,
    organizationId: GUEST_LISTINGS_ORG_ID,
    orgSlug: GUEST_LISTINGS_ORG_SLUG,
  };
}
