import "server-only";

import { createHash } from "node:crypto";
import { and, eq, gte, isNull, sql } from "drizzle-orm";

import { normalizeAuthEmail } from "@/lib/auth/email-registration";
import { env } from "@/lib/config/env";
import { getDb } from "@/lib/db/client";
import { guestListingAttempts, properties } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { normalizeWhatsAppPhone } from "@/lib/marketplace/whatsapp-inquiry";
import {
  loadPropertyPublicSnapshot,
  maybeNotifySavedSearchAlertsOnEligibilityChange,
} from "@/lib/marketplace/public-eligibility";
import { regenerateMatchesForProperty } from "@/lib/matching/service";
import { logPropertyActivity } from "@/lib/properties/activity-log";
import {
  ensureGuestListingsMembership,
  ensureGuestListingsOrganization,
} from "@/lib/properties/guest-listings-org";
import type { GuestPropertyForm } from "@/lib/validation/guest-property";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 8;

function hashIp(ip: string): string {
  const secret = env().AUTH_SECRET ?? "dev-rate-limit";
  return createHash("sha256").update(`${secret}:guest-listing:${ip}`).digest("hex");
}

async function checkGuestListingRateLimit(ipHash: string): Promise<boolean> {
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const [row] = await getDb()
    .select({ value: sql<number>`count(*)::int` })
    .from(guestListingAttempts)
    .where(
      and(eq(guestListingAttempts.ipHash, ipHash), gte(guestListingAttempts.createdAt, since)),
    );
  return Number(row?.value ?? 0) < RATE_LIMIT_MAX;
}

async function recordGuestListingAttempt(ipHash: string): Promise<void> {
  await getDb().insert(guestListingAttempts).values({ ipHash });
}

function normalizeGuestPhone(raw: string | null): string | null {
  if (!raw?.trim()) return null;
  const asWa = normalizeWhatsAppPhone(raw);
  if (asWa) return `+${asWa}`;
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 8 ? digits : null;
}

export type CreateGuestListingResult =
  | { ok: true; propertyId: string; listingUrl: string }
  | { ok: false; code: "rate_limited" | "not_configured" | "spam" };

export async function createGuestListing(
  data: GuestPropertyForm,
  clientIp: string,
): Promise<CreateGuestListingResult> {
  if (data.website) {
    return { ok: false, code: "spam" };
  }

  const ipHash = hashIp(clientIp || "unknown");
  if (!(await checkGuestListingRateLimit(ipHash))) {
    return { ok: false, code: "rate_limited" };
  }

  const org = await ensureGuestListingsOrganization();
  const contactEmail = data.contactEmail ? normalizeAuthEmail(data.contactEmail) : null;
  const contactPhone = normalizeGuestPhone(data.contactPhone);
  const whatsapp =
    contactPhone && contactPhone.startsWith("+") ? contactPhone : contactPhone;

  const propertyId = await withOrgContext(org.id, async (tx) => {
    const [row] = await tx
      .insert(properties)
      .values({
        organizationId: org.id,
        title: data.title,
        status: "active",
        transactionType: data.transactionType,
        price: data.price,
        currency: data.currency,
        city: data.city,
        neighborhood: data.neighborhood,
        country: "Kosovo",
        propertyType: data.propertyType,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        sizeSqm: data.sizeSqm,
        description: data.description,
        marketplaceVisible: true,
        marketplaceWhatsappPhone: whatsapp,
        guestContactEmail: contactEmail,
        guestContactPhone: contactPhone,
        listingAgentId: null,
        createdById: null,
      })
      .returning({ id: properties.id });

    await logPropertyActivity(tx, {
      organizationId: org.id,
      propertyId: row!.id,
      type: "property_created",
      summary: `${data.title} was submitted without an account`,
      actorUserId: null,
      metadata: {
        guest: true,
        hasContactEmail: Boolean(contactEmail),
        hasContactPhone: Boolean(contactPhone),
      },
    });

    return row!.id;
  });

  await recordGuestListingAttempt(ipHash);
  await regenerateMatchesForProperty(org.id, propertyId);

  const after = await loadPropertyPublicSnapshot(org.id, propertyId);
  await maybeNotifySavedSearchAlertsOnEligibilityChange(org.id, propertyId, null, after);

  return {
    ok: true,
    propertyId,
    listingUrl: `/listing/${propertyId}`,
  };
}

export type ClaimGuestListingsResult = {
  claimedCount: number;
  orgSlug: string | null;
};

/** Links unclaimed guest listings to a verified user by email (and phone when email absent on listing). */
export async function claimGuestListingsForUser(input: {
  userId: string;
  email: string;
}): Promise<ClaimGuestListingsResult> {
  const email = normalizeAuthEmail(input.email);
  if (!email) return { claimedCount: 0, orgSlug: null };

  const org = await ensureGuestListingsOrganization();

  const rows = await getDb()
    .select({ id: properties.id, guestContactPhone: properties.guestContactPhone })
    .from(properties)
    .where(
      and(
        eq(properties.organizationId, org.id),
        isNull(properties.createdById),
        sql`lower(${properties.guestContactEmail}) = ${email}`,
      ),
    );

  if (rows.length === 0) {
    return { claimedCount: 0, orgSlug: null };
  }

  await ensureGuestListingsMembership(input.userId);

  const now = new Date();
  for (const row of rows) {
    await withOrgContext(org.id, async (tx) => {
      await tx
        .update(properties)
        .set({
          createdById: input.userId,
          listingAgentId: input.userId,
          guestClaimedAt: now,
          updatedAt: now,
        })
        .where(eq(properties.id, row.id));

      await logPropertyActivity(tx, {
        organizationId: org.id,
        propertyId: row.id,
        type: "details_updated",
        summary: "Listing linked to your account",
        actorUserId: input.userId,
        metadata: { claim: "guest_contact_email" },
      });
    });
  }

  return { claimedCount: rows.length, orgSlug: org.slug };
}
