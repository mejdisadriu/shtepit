import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { organizations } from "@/lib/db/schema";
import type { PlatformAdminContext } from "@/lib/platform-admin/guards";
import { recordPlatformAuditEvent } from "@/lib/platform-admin/audit";
import type { AgencyStatus } from "@/lib/platform-admin/domain";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

async function setAgencyStatus(
  ctx: PlatformAdminContext,
  organizationId: string,
  status: AgencyStatus,
  extra?: { verified?: boolean; reason?: string },
) {
  if (ctx.role !== "super_admin" && ctx.role !== "moderator") {
    throw new ForbiddenError("Your role cannot manage agencies.");
  }

  const [org] = await getDb()
    .select()
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);
  if (!org) throw new NotFoundError("Agency not found.");

  await getDb()
    .update(organizations)
    .set({
      agencyStatus: status,
      verifiedAt: extra?.verified ? new Date() : org.verifiedAt,
      agencySuspensionReason: status === "suspended" ? extra?.reason?.trim() || null : null,
    })
    .where(eq(organizations.id, organizationId));

  await recordPlatformAuditEvent({
    actorUserId: ctx.user.id,
    action: `agency.${status}`,
    resourceType: "organization",
    resourceId: organizationId,
    metadata: { reason: extra?.reason ?? null },
  });
}

export async function approveAgency(ctx: PlatformAdminContext, organizationId: string) {
  await setAgencyStatus(ctx, organizationId, "active");
}

export async function verifyAgency(ctx: PlatformAdminContext, organizationId: string) {
  await setAgencyStatus(ctx, organizationId, "active", { verified: true });
}

export async function suspendAgency(
  ctx: PlatformAdminContext,
  organizationId: string,
  reason: string,
) {
  await setAgencyStatus(ctx, organizationId, "suspended", { reason });
}