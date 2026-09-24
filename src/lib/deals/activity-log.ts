import "server-only";

import { eq, sql } from "drizzle-orm";

import type { DealActivityType } from "@/lib/deals/domain";
import { dealActivities, deals } from "@/lib/db/schema";
import type { AppTransaction } from "@/lib/db/tenant";

type LogDealActivityInput = {
  organizationId: string;
  dealId: string;
  type: DealActivityType;
  summary: string;
  detail?: string | null;
  actorUserId?: string | null;
  metadata?: Record<string, unknown>;
  occurredAt?: Date;
};

export async function logDealActivity(
  tx: AppTransaction,
  input: LogDealActivityInput,
): Promise<void> {
  await tx.insert(dealActivities).values({
    organizationId: input.organizationId,
    dealId: input.dealId,
    type: input.type,
    summary: input.summary,
    detail: input.detail ?? null,
    actorUserId: input.actorUserId ?? null,
    metadata: input.metadata ?? {},
    occurredAt: input.occurredAt ?? new Date(),
  });

  await tx
    .update(deals)
    .set({ updatedAt: sql`now()` })
    .where(eq(deals.id, input.dealId));
}
