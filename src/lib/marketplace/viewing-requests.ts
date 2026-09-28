import "server-only";

import { and, eq } from "drizzle-orm";

import type { SessionUser } from "@/lib/auth/session";
import { logClientActivity } from "@/lib/crm/activity-log";
import { AppError } from "@/lib/errors";
import { clients, properties, viewings } from "@/lib/db/schema";
import { getDb } from "@/lib/db/client";
import { runInOrgContext } from "@/lib/db/tenant";
import { getPublicListingForInquiry } from "@/lib/marketplace/queries";
import { DEFAULT_VIEWING_DURATION_MINUTES } from "@/lib/viewings/domain";
import type { z } from "zod";
import type { marketplaceViewingRequestSchema } from "@/lib/validation/reviews";

type RequestInput = z.infer<typeof marketplaceViewingRequestSchema>;

export async function requestMarketplaceViewing(
  user: SessionUser,
  input: RequestInput,
): Promise<{ viewingId: string }> {
  const listing = await getPublicListingForInquiry(input.propertyId);
  if (!listing) {
    throw new AppError("not_found", "Listing not found.");
  }

  if (!listing.listingAgentId) {
    throw new AppError("invalid_input", "This listing cannot accept viewing requests yet.");
  }

  const db = getDb();

  const viewingId = await runInOrgContext(db, listing.organizationId, async (tx) => {
    const [existingClient] = await tx
      .select({ id: clients.id })
      .from(clients)
      .where(
        and(
          eq(clients.organizationId, listing.organizationId),
          eq(clients.email, user.email),
        ),
      )
      .limit(1);

    let clientId = existingClient?.id;

    if (!clientId) {
      const [created] = await tx
        .insert(clients)
        .values({
          organizationId: listing.organizationId,
          name: user.name?.trim() || user.email.split("@")[0] || "Marketplace visitor",
          email: user.email,
          phone: input.phone.trim(),
          stage: "new",
          source: "marketplace_viewing",
          sourcePropertyId: listing.id,
          requirements: input.message?.trim() || null,
          urgency: "high",
          assignedAgentId: listing.listingAgentId,
        })
        .returning({ id: clients.id });
      clientId = created!.id;
    }

    const [viewing] = await tx
      .insert(viewings)
      .values({
        organizationId: listing.organizationId,
        clientId,
        propertyId: listing.id,
        assignedAgentId: listing.listingAgentId!,
        marketplaceUserId: user.id,
        source: "marketplace",
        status: "requested",
        requestedAt: new Date(),
        requestMessage: input.message?.trim() || null,
        startsAt: input.preferredStartsAt,
        durationMinutes: input.durationMinutes ?? DEFAULT_VIEWING_DURATION_MINUTES,
        notes: input.message?.trim() || null,
      })
      .returning({ id: viewings.id });

    await logClientActivity(tx, {
      organizationId: listing.organizationId,
      clientId,
      type: "viewing",
      summary: "Marketplace viewing requested",
      detail: input.preferredStartsAt.toISOString(),
      metadata: { viewingId: viewing!.id, propertyId: listing.id, marketplaceUserId: user.id },
    });

    return viewing!.id;
  });

  return { viewingId };
}
