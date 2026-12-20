import "server-only";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/lib/db/client";
import { promotionPackages } from "@/lib/db/schema";
import type { PlatformAdminContext } from "@/lib/platform-admin/guards";
import { canManagePayments } from "@/lib/platform-admin/guards";
import { recordPlatformAuditEvent } from "@/lib/platform-admin/audit";
import { ForbiddenError } from "@/lib/errors";

export const promotionPackageInputSchema = z.object({
  slug: z.string().min(2).max(64),
  name: z.string().min(2).max(120),
  description: z.string().max(2000).optional(),
  priceCents: z.coerce.number().int().min(0),
  currency: z.string().length(3).default("EUR"),
  durationDays: z.coerce.number().int().min(1).max(365),
  tier: z.enum([
    "featured",
    "premium",
    "homepage_featured",
    "location_boost",
    "extended_duration",
  ]),
  features: z.array(z.string()).default([]),
  active: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

export async function upsertPromotionPackage(
  ctx: PlatformAdminContext,
  input: z.infer<typeof promotionPackageInputSchema>,
  existingId?: string,
) {
  if (!canManagePayments(ctx.role)) {
    throw new ForbiddenError("Your role cannot manage promotion packages.");
  }
  const data = promotionPackageInputSchema.parse(input);
  const db = getDb();

  if (existingId) {
    await db
      .update(promotionPackages)
      .set({
        slug: data.slug,
        name: data.name,
        description: data.description ?? null,
        priceCents: data.priceCents,
        currency: data.currency,
        durationDays: data.durationDays,
        tier: data.tier,
        features: data.features,
        active: data.active,
        sortOrder: data.sortOrder,
      })
      .where(eq(promotionPackages.id, existingId));
    await recordPlatformAuditEvent({
      actorUserId: ctx.user.id,
      action: "package.updated",
      resourceType: "promotion_package",
      resourceId: existingId,
    });
    return existingId;
  }

  const [row] = await db
    .insert(promotionPackages)
    .values({
      slug: data.slug,
      name: data.name,
      description: data.description ?? null,
      priceCents: data.priceCents,
      currency: data.currency,
      durationDays: data.durationDays,
      tier: data.tier,
      features: data.features,
      active: data.active,
      sortOrder: data.sortOrder,
    })
    .returning({ id: promotionPackages.id });

  await recordPlatformAuditEvent({
    actorUserId: ctx.user.id,
    action: "package.created",
    resourceType: "promotion_package",
    resourceId: row!.id,
  });
  return row!.id;
}