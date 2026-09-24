import "server-only";

import { eq } from "drizzle-orm";

import { logDealActivity } from "@/lib/deals/activity-log";
import { canUpdateDeal } from "@/lib/deals/authorization";
import type { OrgContext } from "@/lib/authz/guards";
import { dealDocuments, deals } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { storeObject } from "@/lib/media/service";

const MAX_DOC_BYTES = 15 * 1024 * 1024;

async function loadDealAccess(context: OrgContext, dealId: string) {
  const [row] = await withOrgContext(context.organization.id, async (tx) =>
    tx
      .select({
        assignedAgentId: deals.assignedAgentId,
        status: deals.status,
      })
      .from(deals)
      .where(eq(deals.id, dealId))
      .limit(1),
  );
  if (!row) throw new NotFoundError("Deal not found.");
  return {
    assignedAgentId: row.assignedAgentId,
    status: row.status as import("@/lib/deals/domain").DealStatus,
  };
}

export async function uploadDealDocument(
  context: OrgContext,
  dealId: string,
  label: string,
  file: File,
): Promise<void> {
  const access = await loadDealAccess(context, dealId);
  if (access.status === "closed" || access.status === "cancelled") {
    throw new ForbiddenError("Documents cannot be added to a finished deal.");
  }
  if (!canUpdateDeal(context.role, context.user.id, access)) {
    throw new ForbiddenError("You cannot upload documents for this deal.");
  }
  if (file.size > MAX_DOC_BYTES) {
    throw new ForbiddenError("Document must be 15 MB or smaller.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await storeObject({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    category: "documents",
    filename: file.name,
    mimeType: file.type || "application/octet-stream",
    body: buffer,
  });

  await withOrgContext(context.organization.id, async (tx) => {
    await tx.insert(dealDocuments).values({
      organizationId: context.organization.id,
      dealId,
      storageObjectId: stored.id,
      label,
    });

    await logDealActivity(tx, {
      organizationId: context.organization.id,
      dealId,
      type: "document_added",
      summary: `Document: ${label}`,
      actorUserId: context.user.id,
    });
  });
}
