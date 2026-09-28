import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";

import { leadRoutingRules, memberships } from "@/lib/db/schema";
import type { AppTransaction } from "@/lib/db/tenant";

export type LeadRoutingStrategy = "listing_agent" | "round_robin" | "fallback_agent";

const ROUTING_MEMBER_ROLES = ["owner", "admin", "manager", "agent"] as const;

export async function resolveLeadAssignee(
  tx: AppTransaction,
  organizationId: string,
  listingAgentId: string | null,
): Promise<string | null> {
  const [rule] = await tx
    .select()
    .from(leadRoutingRules)
    .where(eq(leadRoutingRules.organizationId, organizationId))
    .limit(1);

  if (!rule?.enabled) {
    return listingAgentId;
  }

  switch (rule.strategy as LeadRoutingStrategy) {
    case "listing_agent":
      return listingAgentId ?? rule.fallbackAgentId;
    case "fallback_agent":
      return rule.fallbackAgentId ?? listingAgentId;
    case "round_robin":
      return pickRoundRobinAgent(tx, organizationId, rule.roundRobinCursor, listingAgentId, rule.fallbackAgentId);
    default:
      return listingAgentId;
  }
}

async function pickRoundRobinAgent(
  tx: AppTransaction,
  organizationId: string,
  cursor: string | null,
  listingAgentId: string | null,
  fallbackAgentId: string | null,
): Promise<string | null> {
  const members = await tx
    .select({ userId: memberships.userId })
    .from(memberships)
    .where(
      and(
        eq(memberships.organizationId, organizationId),
        inArray(memberships.role, [...ROUTING_MEMBER_ROLES]),
      ),
    )
    .orderBy(asc(memberships.userId));

  if (members.length === 0) {
    return listingAgentId ?? fallbackAgentId;
  }

  const ids = members.map((m) => m.userId);
  const cursorIndex = cursor ? ids.indexOf(cursor) : -1;
  const nextIndex = (cursorIndex + 1) % ids.length;
  const nextId = ids[nextIndex]!;

  await tx
    .update(leadRoutingRules)
    .set({ roundRobinCursor: nextId, updatedAt: new Date() })
    .where(eq(leadRoutingRules.organizationId, organizationId));

  return nextId;
}

export async function getLeadRoutingRule(
  tx: AppTransaction,
  organizationId: string,
): Promise<typeof leadRoutingRules.$inferSelect | null> {
  const [row] = await tx
    .select()
    .from(leadRoutingRules)
    .where(eq(leadRoutingRules.organizationId, organizationId))
    .limit(1);
  return row ?? null;
}

export async function upsertLeadRoutingRule(
  tx: AppTransaction,
  organizationId: string,
  data: {
    enabled: boolean;
    strategy: LeadRoutingStrategy;
    fallbackAgentId: string | null;
  },
): Promise<void> {
  await tx
    .insert(leadRoutingRules)
    .values({
      organizationId,
      enabled: data.enabled,
      strategy: data.strategy,
      fallbackAgentId: data.fallbackAgentId,
    })
    .onConflictDoUpdate({
      target: leadRoutingRules.organizationId,
      set: {
        enabled: data.enabled,
        strategy: data.strategy,
        fallbackAgentId: data.fallbackAgentId,
        updatedAt: new Date(),
      },
    });
}
