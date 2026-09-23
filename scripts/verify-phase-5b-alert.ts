#!/usr/bin/env node
/**
 * Phase 5b end-to-end verification (development DB + dev-outbox.jsonl).
 *
 *   NODE_ENV=development node --env-file-if-exists=.env.local --import ./scripts/node-preload.mjs scripts/verify-phase-5b-alert.ts
 */
import { and, eq, ilike } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";

import type { Database } from "@/lib/db/client";
import {
  marketplaceSavedSearchAlerts,
  marketplaceSavedSearches,
  organizations,
  properties,
  schema,
} from "@/lib/db/schema";
import {
  isPropertyPubliclyEligible,
  loadPropertyPublicSnapshot,
  maybeNotifySavedSearchAlertsOnEligibilityChange,
} from "@/lib/marketplace/public-eligibility";
import { parseSavedSearchCriteria } from "@/lib/marketplace/saved-searches";

const ORG_SLUG = "kosova-estate";
const SEARCH_EMAIL = "sdfsd@hotmail.com";
const TITLE_NEEDLE = "banes";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL missing");
    process.exit(1);
  }

  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema }) as unknown as Database;

  const [org] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.slug, ORG_SLUG))
    .limit(1);
  if (!org) throw new Error("org not found");

  const [property] = await db
    .select()
    .from(properties)
    .where(
      and(eq(properties.organizationId, org.id), ilike(properties.title, `%${TITLE_NEEDLE}%`)),
    )
    .limit(1);
  if (!property) throw new Error("property not found");

  const [saved] = await db
    .select()
    .from(marketplaceSavedSearches)
    .where(eq(marketplaceSavedSearches.email, SEARCH_EMAIL))
    .limit(1);
  if (!saved) throw new Error("saved search not found");
  if (saved.status !== "active") throw new Error(`saved search status=${saved.status}, expected active`);

  const originalCriteria = saved.criteria;
  const originalStatus = property.status;

  const matchingCriteria = {
    ...parseSavedSearchCriteria(originalCriteria),
    desiredTransactionType: property.transactionType,
    propertyTypes: property.propertyType ? [property.propertyType] : [],
  };

  await db
    .update(marketplaceSavedSearches)
    .set({ criteria: matchingCriteria })
    .where(eq(marketplaceSavedSearches.id, saved.id));

  await db
    .update(properties)
    .set({ status: "draft", marketplaceVisible: true })
    .where(eq(properties.id, property.id));

  const beforeDraft = await loadPropertyPublicSnapshot(org.id, property.id, db);
  console.log("1) Saved search active, criteria aligned:", matchingCriteria);
  console.log("2) Property set to draft for transition:", beforeDraft);

  await db.update(properties).set({ status: "active" }).where(eq(properties.id, property.id));

  const afterActive = await loadPropertyPublicSnapshot(org.id, property.id, db);
  console.log("3) After active:", afterActive, "eligible:", afterActive && isPropertyPubliclyEligible(afterActive));

  await maybeNotifySavedSearchAlertsOnEligibilityChange(
    org.id,
    property.id,
    beforeDraft,
    afterActive,
    db,
  );

  const alerts = await db
    .select()
    .from(marketplaceSavedSearchAlerts)
    .where(
      and(
        eq(marketplaceSavedSearchAlerts.savedSearchId, saved.id),
        eq(marketplaceSavedSearchAlerts.propertyId, property.id),
      ),
    );

  console.log("4) Alert rows:", alerts.length, alerts[0] ? { score: alerts[0].score } : null);

  await db
    .update(marketplaceSavedSearches)
    .set({ criteria: originalCriteria })
    .where(eq(marketplaceSavedSearches.id, saved.id));
  await db
    .update(properties)
    .set({ status: originalStatus })
    .where(eq(properties.id, property.id));

  await client.end();
  console.log("5) Reverted property status and saved-search criteria.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
