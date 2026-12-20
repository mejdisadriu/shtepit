import "server-only";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/lib/db/client";
import { platformListingReports, properties } from "@/lib/db/schema";
import type { PlatformAdminContext } from "@/lib/platform-admin/guards";
import { recordPlatformAuditEvent } from "@/lib/platform-admin/audit";
import { REPORT_CATEGORIES } from "@/lib/platform-admin/domain";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

export const submitListingReportSchema = z.object({
  propertyId: z.string().uuid(),
  organizationId: z.string().min(1).optional(),
  category: z.enum(REPORT_CATEGORIES),
  details: z.string().max(4000).optional(),
  reporterEmail: z.string().email().optional(),
});

export async function submitPublicListingReport(
  input: z.infer<typeof submitListingReportSchema> & { reporterUserId?: string | null },
) {
  const parsed = submitListingReportSchema.parse(input);
  const db = getDb();

  const [listing] = await db
    .select({ id: properties.id, organizationId: properties.organizationId })
    .from(properties)
    .where(eq(properties.id, parsed.propertyId))
    .limit(1);
  if (!listing) throw new NotFoundError("Listing not found.");

  await db.insert(platformListingReports).values({
    propertyId: parsed.propertyId,
    organizationId: listing.organizationId,
    reporterUserId: input.reporterUserId ?? null,
    reporterEmail: parsed.reporterEmail ?? null,
    category: parsed.category,
    details: parsed.details?.trim() || null,
  });
}

export async function resolveListingReport(
  ctx: PlatformAdminContext,
  reportId: string,
  status: "resolved" | "dismissed" | "in_review",
  note?: string,
) {
  if (ctx.role !== "super_admin" && ctx.role !== "moderator") {
    throw new ForbiddenError("Your role cannot resolve reports.");
  }

  const [report] = await getDb()
    .select()
    .from(platformListingReports)
    .where(eq(platformListingReports.id, reportId))
    .limit(1);
  if (!report) throw new NotFoundError("Report not found.");

  await getDb()
    .update(platformListingReports)
    .set({
      status,
      resolutionNote: note?.trim() || null,
      resolvedById: ctx.user.id,
      resolvedAt: status === "resolved" || status === "dismissed" ? new Date() : null,
    })
    .where(eq(platformListingReports.id, reportId));

  await recordPlatformAuditEvent({
    actorUserId: ctx.user.id,
    action: `report.${status}`,
    resourceType: "listing_report",
    resourceId: reportId,
    metadata: { note: note ?? null, propertyId: report.propertyId },
  });
}