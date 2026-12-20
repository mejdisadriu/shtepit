import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";

import { env } from "@/lib/config/env";
import type { Database } from "@/lib/db/client";
import { getDb } from "@/lib/db/client";
import { marketplaceSavedSearches } from "@/lib/db/schema";
import type { SavedSearchCriteria } from "@/lib/marketplace/saved-search-criteria";
import type { SavedSearchFormInput } from "@/lib/validation/marketplace-saved-search";

function tokenSecret(): string {
  return env().AUTH_SECRET ?? "dev-saved-search-token";
}

function hashToken(token: string): string {
  return createHash("sha256").update(`${tokenSecret()}:${token}`).digest("hex");
}

function generateToken(): string {
  return randomBytes(32).toString("base64url");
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
  };
}

export type AccountSavedSearchRow = {
  id: string;
  criteria: SavedSearchCriteria;
  status: string;
  createdAt: Date;
};

export async function listAccountSavedSearches(
  userId: string,
  db: Database = getDb(),
): Promise<AccountSavedSearchRow[]> {
  const rows = await db
    .select({
      id: marketplaceSavedSearches.id,
      criteria: marketplaceSavedSearches.criteria,
      status: marketplaceSavedSearches.status,
      createdAt: marketplaceSavedSearches.createdAt,
    })
    .from(marketplaceSavedSearches)
    .where(
      and(
        eq(marketplaceSavedSearches.userId, userId),
        eq(marketplaceSavedSearches.status, "active"),
      ),
    )
    .orderBy(desc(marketplaceSavedSearches.createdAt))
    .limit(50);

  return rows.map((row) => ({
    id: row.id,
    criteria: row.criteria as SavedSearchCriteria,
    status: row.status,
    createdAt: row.createdAt,
  }));
}

export async function createAccountSavedSearch(
  userId: string,
  email: string,
  input: SavedSearchFormInput,
  db: Database = getDb(),
): Promise<{ ok: true; id: string } | { ok: false; code: "spam" }> {
  if (input.website) return { ok: false, code: "spam" };

  const manageToken = generateToken();
  const criteria = criteriaFromForm(input);

  const [row] = await db
    .insert(marketplaceSavedSearches)
    .values({
      email: email.toLowerCase(),
      userId,
      criteria,
      status: "active",
      manageTokenHash: hashToken(manageToken),
      confirmedAt: new Date(),
      confirmTokenHash: null,
      confirmExpiresAt: null,
    })
    .returning({ id: marketplaceSavedSearches.id });

  return { ok: true, id: row!.id };
}

export async function unsubscribeAccountSavedSearch(
  userId: string,
  savedSearchId: string,
  db: Database = getDb(),
): Promise<boolean> {
  const [row] = await db
    .select({ id: marketplaceSavedSearches.id })
    .from(marketplaceSavedSearches)
    .where(
      and(
        eq(marketplaceSavedSearches.id, savedSearchId),
        eq(marketplaceSavedSearches.userId, userId),
        eq(marketplaceSavedSearches.status, "active"),
      ),
    )
    .limit(1);
  if (!row) return false;
  await db
    .update(marketplaceSavedSearches)
    .set({ status: "unsubscribed", unsubscribedAt: new Date() })
    .where(eq(marketplaceSavedSearches.id, savedSearchId));
  return true;
}