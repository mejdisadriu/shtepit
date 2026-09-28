"use server";

import { eq } from "drizzle-orm";

import { acceptOrganizationInvitation } from "@/lib/organizations/members";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { invitations, organizations } from "@/lib/db/schema";
import { isAppError } from "@/lib/errors";

export async function acceptInvitationAction(
  invitationId: string,
): Promise<{ ok: true; orgSlug: string } | { ok: false; message: string }> {
  await requireUser(`/invitations/${invitationId}`);
  try {
    const [before] = await getDb()
      .select({ orgSlug: organizations.slug })
      .from(invitations)
      .innerJoin(organizations, eq(organizations.id, invitations.organizationId))
      .where(eq(invitations.id, invitationId))
      .limit(1);

    await acceptOrganizationInvitation(invitationId);

    const orgSlug = before?.orgSlug;
    if (!orgSlug) {
      return { ok: false, message: "Organization could not be resolved." };
    }
    return { ok: true, orgSlug };
  } catch (error) {
    return {
      ok: false,
      message: isAppError(error) ? error.userMessage : "This invitation could not be accepted.",
    };
  }
}
