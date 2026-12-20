import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import type { PlatformAdminContext } from "@/lib/platform-admin/guards";
import { recordPlatformAuditEvent } from "@/lib/platform-admin/audit";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

export async function suspendPlatformUser(
  ctx: PlatformAdminContext,
  userId: string,
  reason: string,
) {
  if (ctx.role !== "super_admin" && ctx.role !== "moderator") {
    throw new ForbiddenError("Your role cannot suspend users.");
  }
  if (userId === ctx.user.id) {
    throw new ForbiddenError("You cannot suspend your own account.");
  }

  const [row] = await getDb().select().from(users).where(eq(users.id, userId)).limit(1);
  if (!row) throw new NotFoundError("User not found.");

  await getDb()
    .update(users)
    .set({ suspendedAt: new Date(), suspensionReason: reason.trim() || null })
    .where(eq(users.id, userId));

  await recordPlatformAuditEvent({
    actorUserId: ctx.user.id,
    action: "user.suspended",
    resourceType: "user",
    resourceId: userId,
    metadata: { reason },
  });
}

export async function reactivatePlatformUser(ctx: PlatformAdminContext, userId: string) {
  if (ctx.role !== "super_admin" && ctx.role !== "moderator") {
    throw new ForbiddenError("Your role cannot reactivate users.");
  }

  const [row] = await getDb().select().from(users).where(eq(users.id, userId)).limit(1);
  if (!row) throw new NotFoundError("User not found.");

  await getDb()
    .update(users)
    .set({ suspendedAt: null, suspensionReason: null })
    .where(eq(users.id, userId));

  await recordPlatformAuditEvent({
    actorUserId: ctx.user.id,
    action: "user.reactivated",
    resourceType: "user",
    resourceId: userId,
  });
}