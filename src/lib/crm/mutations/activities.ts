import "server-only";

import { eq } from "drizzle-orm";

import { logClientActivity } from "@/lib/crm/activity-log";
import { canUpdateClient } from "@/lib/crm/authorization";
import type { OrgContext } from "@/lib/authz/guards";
import { clients } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import type { LoggableActivityType } from "@/lib/crm/domain";
import { ACTIVITY_LABELS } from "@/lib/crm/domain";

export async function logManualActivity(
  context: OrgContext,
  clientId: string,
  type: LoggableActivityType,
  summary: string,
  detail?: string | null,
): Promise<void> {
  const [client] = await withOrgContext(context.organization.id, async (tx) => {
    return tx
      .select({ assignedAgentId: clients.assignedAgentId })
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);
  });

  if (!client) throw new NotFoundError("Client not found.");
  if (!canUpdateClient(context.role, context.user.id, client)) {
    throw new ForbiddenError("You cannot log activity for this client.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId,
      type,
      summary: summary || ACTIVITY_LABELS[type],
      detail: detail ?? null,
      actorUserId: context.user.id,
    });
  });
}
