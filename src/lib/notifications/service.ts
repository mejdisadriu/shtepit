import "server-only";

import { and, desc, eq, isNull } from "drizzle-orm";

import { notifications } from "@/lib/db/schema";
import type { AppTransaction } from "@/lib/db/tenant";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  createdAt: Date;
  readAt: Date | null;
};

export async function createNotification(
  tx: AppTransaction,
  input: {
    organizationId: string;
    userId: string;
    type: string;
    title: string;
    body: string;
    href?: string | null;
  },
): Promise<void> {
  await tx.insert(notifications).values({
    organizationId: input.organizationId,
    userId: input.userId,
    type: input.type,
    title: input.title,
    body: input.body,
    href: input.href ?? null,
  });
}

export async function listRecentNotifications(
  organizationId: string,
  userId: string,
  limit = 20,
): Promise<NotificationItem[]> {
  const { withOrgContext } = await import("@/lib/db/tenant");
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select()
      .from(notifications)
      .where(
        and(eq(notifications.userId, userId), eq(notifications.organizationId, organizationId)),
      )
      .orderBy(desc(notifications.createdAt))
      .limit(limit);

    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      body: row.body,
      href: row.href,
      createdAt: row.createdAt,
      readAt: row.readAt,
    }));
  });
}

export async function countUnreadNotifications(
  organizationId: string,
  userId: string,
): Promise<number> {
  const { withOrgContext } = await import("@/lib/db/tenant");
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.organizationId, organizationId),
          isNull(notifications.readAt),
        ),
      );
    return rows.length;
  });
}
