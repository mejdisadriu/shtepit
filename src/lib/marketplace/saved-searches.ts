import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";

import { env } from "@/lib/config/env";
import type { Database } from "@/lib/db/client";
import { getDb } from "@/lib/db/client";
import {
  marketplaceSavedSearchAttempts,
  marketplaceSavedSearches,
} from "@/lib/db/schema";
import { sendMail } from "@/lib/email/mailer";
import type { SavedSearchCriteria } from "@/lib/marketplace/saved-search-criteria";
import { SAVED_SEARCH_CONFIRM_TTL_MS } from "@/lib/marketplace/saved-search-constants";
import type { SavedSearchFormInput } from "@/lib/validation/marketplace-saved-search";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

function tokenSecret(): string {
  return env().AUTH_SECRET ?? "dev-saved-search-token";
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

function criteriaFromForm(data: SavedSearchFormInput): SavedSearchCriteria {
  return {
    desiredTransactionType: data.desiredTransactionType,
    budgetMin: data.budgetMin,
    budgetMax: data.budgetMax,
    budgetCurrency: data.budgetCurrency,
    propertyTypes: data.propertyTypes,
    bedroomsMin: data.bedroomsMin,
    bedroomsMax: data.bedroomsMax,
    preferredLocations: data.preferredLocations,
    requirements: data.requirements,
    drawArea: data.drawArea?.trim() || null,
    centerLat: data.centerLat ?? null,
    centerLng: data.centerLng ?? null,
    radiusKm:
      data.radiusKm != null && Number.isFinite(Number(data.radiusKm))
        ? Number(data.radiusKm)
        : null,
  };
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
    .from(marketplaceSavedSearchAttempts)
    .where(
      and(
        eq(marketplaceSavedSearchAttempts.ipHash, ipHash),
        eq(marketplaceSavedSearchAttempts.emailHash, emailHash),
        gte(marketplaceSavedSearchAttempts.createdAt, since),
      ),
    );
  return Number(row?.value ?? 0) < RATE_LIMIT_MAX;
}

async function recordAttempt(db: Database, ipHash: string, email: string): Promise<void> {
  await db.insert(marketplaceSavedSearchAttempts).values({
    ipHash,
    emailHash: hashEmail(email),
  });
}

export type CreateSavedSearchResult =
  | { ok: true }
  | { ok: false; code: "rate_limited" | "spam" };

export async function createPendingSavedSearch(
  input: SavedSearchFormInput,
  clientIp: string,
  dbOverride?: Database,
): Promise<CreateSavedSearchResult> {
  if (input.website) return { ok: false, code: "spam" };

  const db = dbOverride ?? getDb();
  const ipHash = createHash("sha256")
    .update(`${tokenSecret()}:ip:${clientIp || "unknown"}`)
    .digest("hex");

  if (!(await checkRateLimit(db, ipHash, input.email))) {
    return { ok: false, code: "rate_limited" };
  }

  const confirmToken = generateToken();
  const manageToken = generateToken();
  const confirmExpiresAt = new Date(Date.now() + SAVED_SEARCH_CONFIRM_TTL_MS);
  const criteria = criteriaFromForm(input);
  const confirmUrl = `${appBaseUrl()}/alerts/confirm?token=${encodeURIComponent(confirmToken)}`;

  await db.insert(marketplaceSavedSearches).values({
    email: input.email.toLowerCase(),
    criteria,
    status: "pending",
    confirmTokenHash: hashToken(confirmToken),
    confirmExpiresAt,
    manageTokenHash: hashToken(manageToken),
  });

  await sendMail({
    to: input.email,
    subject: "Confirm your Shtëpit marketplace search alert",
    text: [
      "Confirm your saved search to receive email alerts when matching listings are published.",
      "",
      confirmUrl,
      "",
      "This link expires in 7 days. If you did not request this, ignore this email.",
    ].join("\n"),
    html: [
      "<p>Confirm your saved search to receive email alerts when matching listings are published.</p>",
      `<p><a href="${confirmUrl}">Confirm saved search</a></p>`,
      "<p>This link expires in 7 days. If you did not request this, ignore this email.</p>",
    ].join(""),
  });

  await recordAttempt(db, ipHash, input.email);
  return { ok: true };
}

export type ConfirmSavedSearchResult =
  | { ok: true }
  | { ok: false; code: "invalid" | "expired" | "already" };

export async function confirmSavedSearchByToken(
  token: string,
  dbOverride?: Database,
): Promise<ConfirmSavedSearchResult> {
  const db = dbOverride ?? getDb();
  const tokenHash = hashToken(token);

  const [row] = await db
    .select()
    .from(marketplaceSavedSearches)
    .where(eq(marketplaceSavedSearches.confirmTokenHash, tokenHash))
    .limit(1);

  if (!row) return { ok: false, code: "invalid" };
  if (row.status === "active") return { ok: false, code: "already" };
  if (row.status === "unsubscribed") return { ok: false, code: "invalid" };
  if (row.confirmExpiresAt && row.confirmExpiresAt.getTime() < Date.now()) {
    return { ok: false, code: "expired" };
  }

  await db
    .update(marketplaceSavedSearches)
    .set({
      status: "active",
      confirmedAt: new Date(),
      confirmTokenHash: null,
      confirmExpiresAt: null,
    })
    .where(eq(marketplaceSavedSearches.id, row.id));

  return { ok: true };
}

export type UnsubscribeSavedSearchResult = { ok: true } | { ok: false; code: "invalid" };

export async function unsubscribeSavedSearchByToken(
  token: string,
  dbOverride?: Database,
): Promise<UnsubscribeSavedSearchResult> {
  const db = dbOverride ?? getDb();
  const tokenHash = hashToken(token);

  let rowId: string | null = null;

  const [byManage] = await db
    .select({ id: marketplaceSavedSearches.id })
    .from(marketplaceSavedSearches)
    .where(eq(marketplaceSavedSearches.manageTokenHash, tokenHash))
    .limit(1);

  if (byManage) {
    rowId = byManage.id;
  } else {
    const signedId = parseSignedUnsubscribeToken(token);
    if (signedId) rowId = signedId;
  }

  if (!rowId) return { ok: false, code: "invalid" };

  await db
    .update(marketplaceSavedSearches)
    .set({
      status: "unsubscribed",
      unsubscribedAt: new Date(),
    })
    .where(eq(marketplaceSavedSearches.id, rowId));

  return { ok: true };
}

export function buildUnsubscribeUrl(manageToken: string): string {
  return `${appBaseUrl()}/alerts/unsubscribe?token=${encodeURIComponent(manageToken)}`;
}

export function createSignedUnsubscribeToken(savedSearchId: string): string {
  const sig = createHash("sha256")
    .update(`${tokenSecret()}:unsub:${savedSearchId}`)
    .digest("base64url");
  return `${savedSearchId}.${sig}`;
}

function parseSignedUnsubscribeToken(token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const id = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHash("sha256")
    .update(`${tokenSecret()}:unsub:${id}`)
    .digest("base64url");
  if (sig !== expected) return null;
  return id;
}

export function parseSavedSearchCriteria(raw: unknown): SavedSearchCriteria {
  if (!raw || typeof raw !== "object") {
    return {
      desiredTransactionType: null,
      budgetMin: null,
      budgetMax: null,
      budgetCurrency: "EUR",
      propertyTypes: [],
      bedroomsMin: null,
      bedroomsMax: null,
      preferredLocations: [],
      requirements: null,
    };
  }
  const o = raw as Record<string, unknown>;
  const tx = o.desiredTransactionType;
  const budgetString = (value: unknown): string | null => {
    if (typeof value === "string" && value.trim() !== "") return value;
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return null;
  };
  const intOrNull = (value: unknown): number | null => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "") {
      const n = Number.parseInt(value, 10);
      return Number.isFinite(n) ? n : null;
    }
    return null;
  };
  return {
    desiredTransactionType: tx === "sale" || tx === "rent" ? tx : null,
    budgetMin: budgetString(o.budgetMin),
    budgetMax: budgetString(o.budgetMax),
    budgetCurrency: typeof o.budgetCurrency === "string" ? o.budgetCurrency : "EUR",
    propertyTypes: Array.isArray(o.propertyTypes)
      ? o.propertyTypes.filter((v): v is string => typeof v === "string")
      : [],
    bedroomsMin: intOrNull(o.bedroomsMin),
    bedroomsMax: intOrNull(o.bedroomsMax),
    preferredLocations: Array.isArray(o.preferredLocations)
      ? o.preferredLocations.filter((v): v is string => typeof v === "string")
      : [],
    requirements: typeof o.requirements === "string" ? o.requirements : null,
  };
}

/** Test-only: create row and return raw tokens for confirm/unsubscribe flows. */
export async function createPendingSavedSearchForTest(
  db: Database,
  input: SavedSearchFormInput,
): Promise<{ id: string; confirmToken: string; manageToken: string }> {
  const confirmToken = generateToken();
  const manageToken = generateToken();
  const [row] = await db
    .insert(marketplaceSavedSearches)
    .values({
      email: input.email.toLowerCase(),
      criteria: criteriaFromForm(input),
      status: "pending",
      confirmTokenHash: hashToken(confirmToken),
      confirmExpiresAt: new Date(Date.now() + SAVED_SEARCH_CONFIRM_TTL_MS),
      manageTokenHash: hashToken(manageToken),
    })
    .returning({ id: marketplaceSavedSearches.id });
  return { id: row!.id, confirmToken, manageToken };
}

export async function activateSavedSearchForTest(db: Database, id: string): Promise<void> {
  await db
    .update(marketplaceSavedSearches)
    .set({ status: "active", confirmedAt: new Date(), confirmTokenHash: null, confirmExpiresAt: null })
    .where(eq(marketplaceSavedSearches.id, id));
}
