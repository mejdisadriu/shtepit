import "server-only";

import { headers } from "next/headers";

import { getDb } from "@/lib/db/client";
import { platformAuditEvents } from "@/lib/db/schema";

export async function recordPlatformAuditEvent(input: {
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  let ipAddress: string | null = null;
  let userAgent: string | null = null;
  try {
    const list = await headers();
    ipAddress =
      list.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      list.get("x-real-ip") ??
      null;
    userAgent = list.get("user-agent");
  } catch {
    /* background */
  }

  await getDb()
    .insert(platformAuditEvents)
    .values({
      actorUserId: input.actorUserId,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId ?? null,
      metadata: input.metadata ?? {},
      ipAddress,
      userAgent,
    });
}