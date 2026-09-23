import "server-only";

import { eq, sql } from "drizzle-orm";

import type { PropertyActivityType } from "@/lib/properties/domain";
import { properties, propertyActivities } from "@/lib/db/schema";
import type { AppTransaction } from "@/lib/db/tenant";

type LogInput = {
  organizationId: string;
  propertyId: string;
  type: PropertyActivityType;
  summary: string;
  detail?: string | null;
  actorUserId?: string | null;
  metadata?: Record<string, unknown>;
};

export async function logPropertyActivity(tx: AppTransaction, input: LogInput) {
  await tx.insert(propertyActivities).values({
    organizationId: input.organizationId,
    propertyId: input.propertyId,
    type: input.type,
    summary: input.summary,
    detail: input.detail ?? null,
    actorUserId: input.actorUserId ?? null,
    metadata: input.metadata ?? {},
  });

  await tx
    .update(properties)
    .set({ updatedAt: sql`now()` })
    .where(eq(properties.id, input.propertyId));
}
