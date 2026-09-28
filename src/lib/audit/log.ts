import "server-only";

/**
 * Audit trail.
 *
 * Writes go through the tenant-scoped connection, so an entry physically
 * cannot be filed against an organization other than the one in scope — the
 * row-level security WITH CHECK clause rejects it.
 *
 * The tenant role holds SELECT and INSERT on audit_logs and nothing else, so
 * history cannot be rewritten or erased through the application.
 */
import { desc, eq, like } from "drizzle-orm";
import { headers } from "next/headers";

import { auditLogs, users } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";

export type AuditAction =
  | "organization.created"
  | "organization.updated"
  | "member.invited"
  | "member.invitation_revoked"
  | "member.role_changed"
  | "member.removed"
  | "member.joined"
  | "client.deleted"
  | "client.bulk_deleted"
  | "property.deleted"
  | "ai.tool_executed"
  | "ai.tool_proposed"
  | "deal.created"
  | "deal.updated"
  | "deal.closed"
  | "deal.deleted";

export type AuditEvent = {
  organizationId: string;
  actorUserId: string | null;
  action: AuditAction;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
};

async function requestFingerprint() {
  try {
    const list = await headers();
    return {
      ipAddress:
        list.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        list.get("x-real-ip") ??
        null,
      userAgent: list.get("user-agent"),
    };
  } catch {
    // Outside a request scope (a background job, for example).
    return { ipAddress: null, userAgent: null };
  }
}

export async function recordAuditEvent(event: AuditEvent): Promise<void> {
  const { ipAddress, userAgent } = await requestFingerprint();

  await withOrgContext(event.organizationId, async (tx) => {
    await tx.insert(auditLogs).values({
      organizationId: event.organizationId,
      actorUserId: event.actorUserId,
      action: event.action,
      resourceType: event.resourceType,
      resourceId: event.resourceId ?? null,
      metadata: event.metadata ?? {},
      ipAddress,
      userAgent,
    });
  });
}

export type AuditEntry = {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  actorName: string | null;
  actorEmail: string | null;
};

function mapAuditRows(
  rows: {
    id: string;
    action: string;
    resourceType: string;
    resourceId: string | null;
    metadata: unknown;
    createdAt: Date;
    actorName: string | null;
    actorEmail: string | null;
  }[],
): AuditEntry[] {
  return rows.map((row) => ({
    ...row,
    metadata:
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
  }));
}

export async function listAuditEvents(
  organizationId: string,
  limit = 50,
): Promise<AuditEntry[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        resourceType: auditLogs.resourceType,
        resourceId: auditLogs.resourceId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
        actorName: users.name,
        actorEmail: users.email,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);

    return mapAuditRows(rows);
  });
}

/** Audit rows whose action starts with a prefix, e.g. `member.` or `deal.`. */
export async function listAuditEventsByActionPrefix(
  organizationId: string,
  actionPrefix: string,
  limit = 12,
): Promise<AuditEntry[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        resourceType: auditLogs.resourceType,
        resourceId: auditLogs.resourceId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
        actorName: users.name,
        actorEmail: users.email,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .where(like(auditLogs.action, `${actionPrefix}%`))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);

    return mapAuditRows(rows);
  });
}
