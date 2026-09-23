import "server-only";

import { eq, sql } from "drizzle-orm";

import type { ActivityType } from "@/lib/crm/domain";
import { activities, clients } from "@/lib/db/schema";
import type { AppTransaction } from "@/lib/db/tenant";

type LogActivityInput = {
  organizationId: string;
  clientId: string;
  type: ActivityType;
  summary: string;
  detail?: string | null;
  actorUserId?: string | null;
  metadata?: Record<string, unknown>;
  occurredAt?: Date;
};

/** Appends a timeline entry and bumps the client's last activity timestamp. */
export async function logClientActivity(
  tx: AppTransaction,
  input: LogActivityInput,
): Promise<void> {
  await tx.insert(activities).values({
    organizationId: input.organizationId,
    clientId: input.clientId,
    type: input.type,
    summary: input.summary,
    detail: input.detail ?? null,
    actorUserId: input.actorUserId ?? null,
    metadata: input.metadata ?? {},
    occurredAt: input.occurredAt ?? new Date(),
  });

  await tx
    .update(clients)
    .set({ lastActivityAt: sql`now()` })
    .where(eq(clients.id, input.clientId));
}
