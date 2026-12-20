import "server-only";

import { and, desc, eq } from "drizzle-orm";

import type { Stage } from "@/lib/crm/domain";
import { LEAD_STAGES } from "@/lib/crm/domain";
import { activities, clients, notes, tasks, users } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";

export type LeadStageActivityItem = {
  id: string;
  clientId: string;
  clientName: string;
  summary: string;
  detail: string | null;
  type: string;
  occurredAt: Date;
  actorName: string | null;
};

export type LeadStageActivitiesMap = Record<(typeof LEAD_STAGES)[number], LeadStageActivityItem[]>;

export async function listRecentActivitiesForLeadStage(
  organizationId: string,
  stage: Stage,
  limit = 15,
): Promise<LeadStageActivityItem[]> {
  return withOrgContext(organizationId, async (tx) => {
    return tx
      .select({
        id: activities.id,
        clientId: activities.clientId,
        clientName: clients.name,
        summary: activities.summary,
        detail: activities.detail,
        type: activities.type,
        occurredAt: activities.occurredAt,
        actorName: users.name,
      })
      .from(activities)
      .innerJoin(clients, eq(activities.clientId, clients.id))
      .leftJoin(users, eq(activities.actorUserId, users.id))
      .where(and(eq(clients.organizationId, organizationId), eq(clients.stage, stage)))
      .orderBy(desc(activities.occurredAt))
      .limit(limit);
  });
}

export async function listRecentActivitiesForLeadPipeline(
  organizationId: string,
  limitPerStage = 15,
): Promise<LeadStageActivitiesMap> {
  const entries = await Promise.all(
    LEAD_STAGES.map(async (stage) => [
      stage,
      await listRecentActivitiesForLeadStage(organizationId, stage, limitPerStage),
    ] as const),
  );
  return Object.fromEntries(entries) as LeadStageActivitiesMap;
}

export async function listActivitiesForClient(
  organizationId: string,
  clientId: string,
  limit = 50,
) {
  return withOrgContext(organizationId, async (tx) => {
    return tx
      .select()
      .from(activities)
      .where(eq(activities.clientId, clientId))
      .orderBy(desc(activities.occurredAt))
      .limit(limit);
  });
}

export async function listNotesForClient(organizationId: string, clientId: string) {
  return withOrgContext(organizationId, async (tx) => {
    return tx
      .select()
      .from(notes)
      .where(eq(notes.clientId, clientId))
      .orderBy(desc(notes.pinned), desc(notes.createdAt));
  });
}

export async function listTasksForClient(organizationId: string, clientId: string) {
  return withOrgContext(organizationId, async (tx) => {
    return tx
      .select()
      .from(tasks)
      .where(eq(tasks.clientId, clientId))
      .orderBy(desc(tasks.status), tasks.dueAt);
  });
}

export async function listOpenTasksForOrg(organizationId: string, limit = 20) {
  return withOrgContext(organizationId, async (tx) => {
    return tx
      .select()
      .from(tasks)
      .where(eq(tasks.status, "open"))
      .orderBy(tasks.dueAt)
      .limit(limit);
  });
}
