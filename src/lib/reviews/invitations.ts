import "server-only";

import { eq } from "drizzle-orm";

import { env } from "@/lib/config/env";
import { reviewInvitations, viewings } from "@/lib/db/schema";
import { getDb } from "@/lib/db/client";
import { withOrgContext } from "@/lib/db/tenant";
import {
  generateReviewToken,
  hashReviewToken,
  reviewInvitationExpiresAt,
} from "@/lib/reviews/tokens";

export type ReviewInvitationCreated = {
  token: string;
  expiresAt: Date;
  invitationId: string;
};

/** Creates a single-use review invitation after a completed viewing. Idempotent per viewing. */
export async function ensureReviewInvitationForViewing(
  organizationId: string,
  viewingId: string,
): Promise<ReviewInvitationCreated | null> {
  const db = getDb();

  const [viewing] = await db
    .select({
      id: viewings.id,
      marketplaceUserId: viewings.marketplaceUserId,
      status: viewings.status,
    })
    .from(viewings)
    .where(eq(viewings.id, viewingId))
    .limit(1);

  if (!viewing?.marketplaceUserId) return null;
  if (viewing.status !== "completed") return null;

  const existing = await db
    .select({ id: reviewInvitations.id, consumedAt: reviewInvitations.consumedAt })
    .from(reviewInvitations)
    .where(eq(reviewInvitations.viewingId, viewingId))
    .limit(1);

  if (existing[0] && !existing[0].consumedAt) {
    return null;
  }

  const token = generateReviewToken();
  const tokenHash = hashReviewToken(token, env().AUTH_SECRET ?? "dev-review-secret");
  const expiresAt = reviewInvitationExpiresAt();

  const inserted = await withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .insert(reviewInvitations)
      .values({
        organizationId,
        viewingId,
        reviewerUserId: viewing.marketplaceUserId!,
        tokenHash,
        expiresAt,
      })
      .onConflictDoNothing()
      .returning({ id: reviewInvitations.id });

    return rows[0] ?? null;
  });

  if (!inserted) return null;

  return { token, expiresAt, invitationId: inserted.id };
}
