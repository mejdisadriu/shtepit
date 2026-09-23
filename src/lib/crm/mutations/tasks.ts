import "server-only";

import { eq } from "drizzle-orm";

import { logClientActivity } from "@/lib/crm/activity-log";
import { canUpdateAnyClient, canUpdateClient } from "@/lib/crm/authorization";
import type { OrgContext } from "@/lib/authz/guards";
import { clients, tasks } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import type { TaskPriority, TaskStatus } from "@/lib/crm/domain";

async function clientRow(organizationId: string, clientId: string) {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({ id: clients.id, assignedAgentId: clients.assignedAgentId })
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);
    return row ?? null;
  });
}

export async function createTask(
  context: OrgContext,
  input: {
    clientId?: string | null;
    title: string;
    description?: string | null;
    priority: TaskPriority;
    dueAt?: Date | null;
    assignedToId?: string | null;
  },
): Promise<{ id: string }> {
  if (input.clientId) {
    const client = await clientRow(context.organization.id, input.clientId);
    if (!client) throw new NotFoundError("Client not found.");
    if (!canUpdateClient(context.role, context.user.id, client)) {
      throw new ForbiddenError("You cannot add tasks to this client.");
    }
  } else if (!canUpdateAnyClient(context.role)) {
    throw new ForbiddenError("Your role cannot create standalone tasks.");
  }

  return withOrgContext(context.organization.id, async (tx) => {
    const [row] = await tx
      .insert(tasks)
      .values({
        organizationId: context.organization.id,
        clientId: input.clientId ?? null,
        title: input.title,
        description: input.description ?? null,
        priority: input.priority,
        dueAt: input.dueAt ?? null,
        assignedToId: input.assignedToId ?? null,
        createdById: context.user.id,
      })
      .returning({ id: tasks.id });

    if (input.clientId) {
      await logClientActivity(tx, {
        organizationId: context.organization.id,
        clientId: input.clientId,
        type: "task_created",
        summary: `Task: ${input.title}`,
        actorUserId: context.user.id,
      });
    }

    return { id: row!.id };
  });
}

export async function setTaskStatus(
  context: OrgContext,
  taskId: string,
  status: TaskStatus,
): Promise<void> {
  await withOrgContext(context.organization.id, async (tx) => {
    const [task] = await tx.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
    if (!task) throw new NotFoundError("Task not found.");

    if (task.clientId) {
      const [client] = await tx
        .select({ assignedAgentId: clients.assignedAgentId })
        .from(clients)
        .where(eq(clients.id, task.clientId))
        .limit(1);
      if (!client || !canUpdateClient(context.role, context.user.id, client)) {
        throw new ForbiddenError("You cannot update this task.");
      }
    }

    const completedAt = status === "done" ? new Date() : null;
    const completedById = status === "done" ? context.user.id : null;

    await tx
      .update(tasks)
      .set({ status, completedAt, completedById })
      .where(eq(tasks.id, taskId));

    if (task.clientId && status === "done") {
      await logClientActivity(tx, {
        organizationId: context.organization.id,
        clientId: task.clientId,
        type: "task_completed",
        summary: `Completed: ${task.title}`,
        actorUserId: context.user.id,
      });
    }
  });
}
