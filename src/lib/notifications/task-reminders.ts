import "server-only";

import { and, eq, isNotNull, isNull, lte, gte } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { organizations, tasks } from "@/lib/db/schema";
import { createNotification } from "@/lib/notifications/service";
import { withOrgContext } from "@/lib/db/tenant";
import { maybeNotifyAgentWhatsApp } from "@/lib/whatsapp/dispatch";
import { env } from "@/lib/config/env";

export type TaskReminderRunResult = {
  scanned: number;
  notified: number;
};

/**
 * Sends one-time due reminders for open tasks (in-app + optional WhatsApp).
 * Intended for manual/dev invocation until a scheduled worker exists.
 */
export async function processDueTaskReminders(options?: {
  now?: Date;
  lookaheadMinutes?: number;
  graceMinutes?: number;
}): Promise<TaskReminderRunResult> {
  const now = options?.now ?? new Date();
  const lookaheadMs = (options?.lookaheadMinutes ?? 15) * 60 * 1000;
  const graceMs = (options?.graceMinutes ?? 5) * 60 * 1000;
  const windowStart = new Date(now.getTime() - graceMs);
  const windowEnd = new Date(now.getTime() + lookaheadMs);

  const dueTasks = await getDb()
    .select({
      id: tasks.id,
      organizationId: tasks.organizationId,
      title: tasks.title,
      dueAt: tasks.dueAt,
      assignedToId: tasks.assignedToId,
    })
    .from(tasks)
    .where(
      and(
        eq(tasks.status, "open"),
        isNotNull(tasks.dueAt),
        isNull(tasks.reminderSentAt),
        isNotNull(tasks.assignedToId),
        gte(tasks.dueAt, windowStart),
        lte(tasks.dueAt, windowEnd),
      ),
    );

  let notified = 0;

  for (const task of dueTasks) {
    const assigneeId = task.assignedToId;
    if (!assigneeId || !task.dueAt) continue;

    const [org] = await getDb()
      .select({ slug: organizations.slug })
      .from(organizations)
      .where(eq(organizations.id, task.organizationId))
      .limit(1);

    const href = org?.slug ? `/${org.slug}/clients` : null;
    const dueLabel = task.dueAt.toISOString();

    await withOrgContext(task.organizationId, async (tx) => {
      await createNotification(tx, {
        organizationId: task.organizationId,
        userId: assigneeId,
        type: "task_reminder",
        title: "Task due soon",
        body: `"${task.title}" is due ${dueLabel}.`,
        href,
      });

      await tx
        .update(tasks)
        .set({ reminderSentAt: now })
        .where(and(eq(tasks.id, task.id), eq(tasks.organizationId, task.organizationId)));
    });

    const link = org?.slug ? `${env().APP_URL}/${org.slug}` : env().APP_URL;
    await maybeNotifyAgentWhatsApp({
      userId: assigneeId,
      event: "task_reminder",
      text: `Shtëpit: Task due soon — "${task.title}" (${dueLabel}). ${link}`,
    });

    notified += 1;
  }

  return { scanned: dueTasks.length, notified };
}
