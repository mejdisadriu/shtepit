import "server-only";

import { createHash } from "node:crypto";

import { env } from "@/lib/config/env";
import { getDb } from "@/lib/db/client";
import { marketplaceListingReports } from "@/lib/db/schema";
import { getPublicListingById } from "@/lib/marketplace/queries";
import { z } from "zod";

export const listingReportSchema = z.object({
  propertyId: z.string().uuid(),
  reason: z.enum([
    "duplicate",
    "wrong_price",
    "wrong_location",
    "misleading",
    "spam",
    "other",
  ]),
  details: z.string().trim().max(2000).optional().or(z.literal("")),
  email: z.string().trim().email().max(320).optional().or(z.literal("")),
  website: z.string().max(0).optional().or(z.literal("")),
});

export type ListingReportInput = z.infer<typeof listingReportSchema>;

function hashIp(ip: string): string {
  const secret = env().AUTH_SECRET ?? "dev-report";
  return createHash("sha256").update(`${secret}:report-ip:${ip}`).digest("hex");
}

export async function submitListingReport(
  input: ListingReportInput,
  clientIp: string,
): Promise<{ ok: true } | { ok: false; code: "not_found" | "spam" }> {
  if (input.website) return { ok: false, code: "spam" };

  const listing = await getPublicListingById(input.propertyId);
  if (!listing) return { ok: false, code: "not_found" };

  const db = getDb();
  await db.insert(marketplaceListingReports).values({
    propertyId: input.propertyId,
    organizationId: listing.organizationId,
    reason: input.reason,
    details: input.details?.trim() || null,
    reporterEmail: input.email?.trim() || null,
    ipHash: hashIp(clientIp || "unknown"),
  });

  return { ok: true };
}