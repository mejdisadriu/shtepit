import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";

import { env } from "@/lib/config/env";
import type { Database } from "@/lib/db/client";
import { getDb } from "@/lib/db/client";
import {
  guestPropertyListingAttempts,
  guestPropertyListings,
  organizationMarketplaceSettings,
  organizations,
  properties,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { sendMail } from "@/lib/email/mailer";
import { guestListingConfirmEmail, guestListingPublishedEmail } from "@/lib/email/templates";
import { GUEST_LISTING_CONFIRM_TTL_MS } from "@/lib/marketplace/guest-listing-constants";
import {
  loadPropertyPublicSnapshot,
  maybeNotifySavedSearchAlertsOnEligibilityChange,
} from "@/lib/marketplace/public-eligibility";
import { slugify } from "@/lib/utils";
import type { GuestPropertyListingFormInput } from "@/lib/validation/marketplace-guest-listing";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

function tokenSecret(): string {
  return env().AUTH_SECRET ?? "dev-guest-listing-token";
}

function hashToken(token: string): string {
  return createHash("sha256").update(`${tokenSecret()}:${token}`).digest("hex");
}

function hashEmail(email: string): string {
  return createHash("sha256")
    .update(`${tokenSecret()}:email:${email.toLowerCase()}`)
    .digest("hex");
}

function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

function appBaseUrl(): string {
  return (env().APP_URL ?? env().AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function newPrivateOrgId(): string {
  return `priv_${randomBytes(12).toString("hex")}`;
}

function newPrivateOrgSlug(contactName: string): string {
  const base = slugify(contactName) || "private";
  return `private-${base.slice(0, 24)}-${randomBytes(3).toString("hex")}`;
}

async function checkRateLimit(
  db: Database,
  ipHash: string,
  email: string,
): Promise<boolean> {
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const emailHash = hashEmail(email);
  const [row] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(guestPropertyListingAttempts)
    .where(
      and(
        eq(guestPropertyListingAttempts.ipHash, ipHash),
        eq(guestPropertyListingAttempts.emailHash, emailHash),
        gte(guestPropertyListingAttempts.createdAt, since),
      ),
    );
  return Number(row?.value ?? 0) < RATE_LIMIT_MAX;
}

async function recordAttempt(db: Database, ipHash: string, email: string): Promise<void> {
  await db.insert(guestPropertyListingAttempts).values({
    ipHash,
    emailHash: hashEmail(email),
  });
}

export type CreateGuestListingResult =
  | { ok: true }
  | { ok: false; code: "rate_limited" | "spam" };

export async function createPendingGuestListing(
  input: GuestPropertyListingFormInput,
  clientIp: string,
  dbOverride?: Database,
): Promise<CreateGuestListingResult> {
  if (input.website) return { ok: false, code: "spam" };

  const db = dbOverride ?? getDb();
  const ipHash = createHash("sha256")
    .update(`${tokenSecret()}:ip:${clientIp || "unknown"}`)
    .digest("hex");

  if (!(await checkRateLimit(db, ipHash, input.contactEmail))) {
    return { ok: false, code: "rate_limited" };
  }

  const confirmToken = generateToken();
  const confirmExpiresAt = new Date(Date.now() + GUEST_LISTING_CONFIRM_TTL_MS);
  const confirmUrl = `${appBaseUrl()}/marketplace/list/confirm?token=${encodeURIComponent(confirmToken)}`;

  await db.insert(guestPropertyListings).values({
    status: "pending",
    contactName: input.contactName.trim(),
    contactEmail: input.contactEmail.toLowerCase().trim(),
    contactPhone: input.contactPhone,
    whatsappPhone: input.whatsappPhone,
    title: input.title.trim(),
    transactionType: input.transactionType,
    price: input.price,
    currency: input.currency || "EUR",
    addressLine1: input.addressLine1,
    city: input.city.trim(),
    neighborhood: input.neighborhood,
    country: input.country || "Kosovo",
    propertyType: input.propertyType,
    bedrooms: input.bedrooms,
    bathrooms: input.bathrooms,
    sizeSqm: input.sizeSqm,
    floor: input.floor,
    furnished: input.furnished ?? false,
    amenities: input.amenities ?? [],
    description: input.description,
    confirmTokenHash: hashToken(confirmToken),
    confirmExpiresAt,
  });

  await sendMail({
    to: input.contactEmail,
    ...guestListingConfirmEmail(confirmUrl, input.title.trim()),
  });

  await recordAttempt(db, ipHash, input.contactEmail);
  return { ok: true };
}

export type ConfirmGuestListingResult =
  | { ok: true; propertyId: string; manageUrl: string; listingUrl: string }
  | { ok: false; code: "invalid" | "expired" | "already" };

export async function confirmGuestListingByToken(
  token: string,
  dbOverride?: Database,
): Promise<ConfirmGuestListingResult> {
  const db = dbOverride ?? getDb();
  const tokenHash = hashToken(token);

  const [row] = await db
    .select()
    .from(guestPropertyListings)
    .where(eq(guestPropertyListings.confirmTokenHash, tokenHash))
    .limit(1);

  if (!row) return { ok: false, code: "invalid" };
  if (row.status === "published" && row.propertyId) {
    return {
      ok: false,
      code: "already",
    };
  }
  if (row.status === "revoked" || row.status === "expired") {
    return { ok: false, code: "invalid" };
  }
  if (row.confirmExpiresAt && row.confirmExpiresAt.getTime() < Date.now()) {
    await db
      .update(guestPropertyListings)
      .set({ status: "expired" })
      .where(eq(guestPropertyListings.id, row.id));
    return { ok: false, code: "expired" };
  }

  const organizationId = newPrivateOrgId();
  const orgSlug = newPrivateOrgSlug(row.contactName);
  const manageToken = generateToken();
  const manageUrl = `${appBaseUrl()}/marketplace/list/manage?token=${encodeURIComponent(manageToken)}`;

  await db.insert(organizations).values({
    id: organizationId,
    name: row.contactName.trim(),
    slug: orgSlug,
    metadata: JSON.stringify({
      kind: "private_seller",
      guestListingId: row.id,
    }),
  });

  const propertyId = await runInOrgContext(db, organizationId, async (tx) => {
    await tx.insert(organizationMarketplaceSettings).values({
      organizationId,
      enabled: true,
      publicContactEmail: row.contactEmail,
      publicContactPhone: row.contactPhone,
      showAgencyName: false,
      showLogo: false,
    });

    const [created] = await tx
      .insert(properties)
      .values({
        organizationId,
        title: row.title,
        status: "active",
        transactionType: row.transactionType,
        price: row.price,
        currency: row.currency,
        addressLine1: row.addressLine1,
        city: row.city,
        neighborhood: row.neighborhood,
        country: row.country || "",
        propertyType: row.propertyType,
        bedrooms: row.bedrooms,
        bathrooms: row.bathrooms,
        sizeSqm: row.sizeSqm,
        floor: row.floor,
        furnished: row.furnished,
        amenities: row.amenities ?? [],
        description: row.description,
        marketplaceVisible: true,
        marketplaceWhatsappPhone: row.whatsappPhone,
        publishedAt: new Date(),
        listingAgentId: null,
        createdById: null,
      })
      .returning({ id: properties.id });

    return created!.id;
  });

  await db
    .update(guestPropertyListings)
    .set({
      status: "published",
      confirmedAt: new Date(),
      confirmTokenHash: null,
      confirmExpiresAt: null,
      manageTokenHash: hashToken(manageToken),
      organizationId,
      propertyId,
    })
    .where(eq(guestPropertyListings.id, row.id));

  const listingUrl = `${appBaseUrl()}/marketplace/${propertyId}`;

  await sendMail({
    to: row.contactEmail,
    ...guestListingPublishedEmail({
      title: row.title,
      listingUrl,
      manageUrl,
    }),
  });

  const after = await loadPropertyPublicSnapshot(organizationId, propertyId, db);
  await maybeNotifySavedSearchAlertsOnEligibilityChange(
    organizationId,
    propertyId,
    null,
    after,
    db,
  );

  return { ok: true, propertyId, manageUrl, listingUrl };
}

export type GuestListingManageView =
  | {
      ok: true;
      title: string;
      propertyId: string;
      listingUrl: string;
      status: string;
      contactEmail: string;
    }
  | { ok: false; code: "invalid" };

export async function loadGuestListingByManageToken(
  token: string,
  dbOverride?: Database,
): Promise<GuestListingManageView> {
  const db = dbOverride ?? getDb();
  const tokenHash = hashToken(token);

  const [row] = await db
    .select()
    .from(guestPropertyListings)
    .where(eq(guestPropertyListings.manageTokenHash, tokenHash))
    .limit(1);

  if (!row || row.status !== "published" || !row.propertyId) {
    return { ok: false, code: "invalid" };
  }

  return {
    ok: true,
    title: row.title,
    propertyId: row.propertyId,
    listingUrl: `${appBaseUrl()}/marketplace/${row.propertyId}`,
    status: row.status,
    contactEmail: row.contactEmail,
  };
}

export type RevokeGuestListingResult =
  | { ok: true }
  | { ok: false; code: "invalid" };

export async function revokeGuestListingByManageToken(
  token: string,
  dbOverride?: Database,
): Promise<RevokeGuestListingResult> {
  const db = dbOverride ?? getDb();
  const tokenHash = hashToken(token);

  const [row] = await db
    .select()
    .from(guestPropertyListings)
    .where(eq(guestPropertyListings.manageTokenHash, tokenHash))
    .limit(1);

  if (!row || row.status !== "published" || !row.organizationId || !row.propertyId) {
    return { ok: false, code: "invalid" };
  }

  await runInOrgContext(db, row.organizationId, async (tx) => {
    await tx
      .update(properties)
      .set({
        status: "archived",
        marketplaceVisible: false,
        archivedAt: new Date(),
      })
      .where(
        and(eq(properties.organizationId, row.organizationId!), eq(properties.id, row.propertyId!)),
      );

    await tx
      .update(organizationMarketplaceSettings)
      .set({ enabled: false, updatedAt: new Date() })
      .where(eq(organizationMarketplaceSettings.organizationId, row.organizationId!));
  });

  await db
    .update(guestPropertyListings)
    .set({
      status: "revoked",
      revokedAt: new Date(),
      manageTokenHash: null,
    })
    .where(eq(guestPropertyListings.id, row.id));

  return { ok: true };
}

/** Test-only helper. */
export async function createPendingGuestListingForTest(
  db: Database,
  input: GuestPropertyListingFormInput,
): Promise<{ id: string; confirmToken: string }> {
  const confirmToken = generateToken();
  const [row] = await db
    .insert(guestPropertyListings)
    .values({
      status: "pending",
      contactName: input.contactName.trim(),
      contactEmail: input.contactEmail.toLowerCase().trim(),
      contactPhone: input.contactPhone,
      whatsappPhone: input.whatsappPhone,
      title: input.title.trim(),
      transactionType: input.transactionType,
      price: input.price,
      currency: input.currency || "EUR",
      addressLine1: input.addressLine1,
      city: input.city.trim(),
      neighborhood: input.neighborhood,
      country: input.country || "Kosovo",
      propertyType: input.propertyType,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      sizeSqm: input.sizeSqm,
      floor: input.floor,
      furnished: input.furnished ?? false,
      amenities: input.amenities ?? [],
      description: input.description,
      confirmTokenHash: hashToken(confirmToken),
      confirmExpiresAt: new Date(Date.now() + GUEST_LISTING_CONFIRM_TTL_MS),
    })
    .returning({ id: guestPropertyListings.id });

  return { id: row!.id, confirmToken };
}
