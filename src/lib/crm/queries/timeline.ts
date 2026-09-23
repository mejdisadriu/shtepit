import "server-only";

import { desc, eq } from "drizzle-orm";

import { activities, notes, tasks } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";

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
