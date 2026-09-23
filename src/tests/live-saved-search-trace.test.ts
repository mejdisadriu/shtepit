/**
 * Live DB trace for saved-search alerts (uses .env.local DATABASE_URL).
 *
 *   pnpm trace:alerts
 */
import { and, eq, ilike } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "@/lib/db/client";
import {
  marketplaceSavedSearchAlerts,
  marketplaceSavedSearches,
  organizationMarketplaceSettings,
  organizations,
  properties,
  schema,
} from "@/lib/db/schema";
import {
  computeMatch,
  clientProfileFromSavedSearch,
  propertyProfileFromRow,
} from "@/lib/matching/engine";
import {
  isPropertyPubliclyEligible,
  loadPropertyPublicSnapshot,
  maybeNotifySavedSearchAlertsOnEligibilityChange,
} from "@/lib/marketplace/public-eligibility";
import { notifyMarketplaceSavedSearchesForProperty } from "@/lib/marketplace/saved-search-alerts";
import { MARKETPLACE_SAVED_SEARCH_ALERT_THRESHOLD } from "@/lib/marketplace/saved-search-constants";
import { parseSavedSearchCriteria } from "@/lib/marketplace/saved-searches";
import { resetEnvCache } from "@/lib/config/env";
import { readFile } from "node:fs/promises";
import path from "node:path";

const ORG_SLUG = process.env.TRACE_ORG_SLUG ?? "kosova-estate";
const TITLE_NEEDLE = process.env.TRACE_PROPERTY_TITLE ?? "banes";
const SEARCH_EMAIL = process.env.TRACE_SAVED_SEARCH_EMAIL ?? "sdfsd@hotmail.com";

const live = Boolean(process.env.DATABASE_URL);

describe.skipIf(!live)("live saved search alert trace", () => {
  it("prints eligibility, computeMatch, and notify sent count", async () => {
    const client = postgres(process.env.DATABASE_URL!, { max: 1 });
    const db = drizzle(client, { schema }) as unknown as Database;

    const [org] = await db
      .select({ id: organizations.id, slug: organizations.slug })
      .from(organizations)
      .where(eq(organizations.slug, ORG_SLUG))
      .limit(1);
    expect(org).toBeTruthy();

    const [settings] = await db
      .select({ enabled: organizationMarketplaceSettings.enabled })
      .from(organizationMarketplaceSettings)
      .where(eq(organizationMarketplaceSettings.organizationId, org!.id))
      .limit(1);

    const [propertyRow] = await db
      .select()
      .from(properties)
      .where(
        and(eq(properties.organizationId, org!.id), ilike(properties.title, `%${TITLE_NEEDLE}%`)),
      )
      .limit(1);
    expect(propertyRow).toBeTruthy();

    const [saved] = await db
      .select()
      .from(marketplaceSavedSearches)
      .where(eq(marketplaceSavedSearches.email, SEARCH_EMAIL.toLowerCase()))
      .limit(1);
    expect(saved).toBeTruthy();

    const snapshot = await loadPropertyPublicSnapshot(org!.id, propertyRow!.id, db);
    const criteria = parseSavedSearchCriteria(saved!.criteria);
    const propertyProfile = propertyProfileFromRow({
      id: propertyRow!.id,
      title: propertyRow!.title,
      status: propertyRow!.status,
      transactionType: propertyRow!.transactionType,
      price: propertyRow!.price,
      currency: propertyRow!.currency,
      propertyType: propertyRow!.propertyType,
      bedrooms: propertyRow!.bedrooms,
      city: propertyRow!.city,
      neighborhood: propertyRow!.neighborhood,
      addressLine1: propertyRow!.addressLine1,
      parking: propertyRow!.parking,
      furnished: propertyRow!.furnished,
      amenities: propertyRow!.amenities ?? [],
      sizeSqm: propertyRow!.sizeSqm,
      description: propertyRow!.description,
    });
    const clientProfile = clientProfileFromSavedSearch(saved!.id, criteria);
    const match = computeMatch(clientProfile, propertyProfile);

    console.log("--- live trace: DB ---");
    console.log({
      orgSlug: org!.slug,
      marketplaceEnabled: settings?.enabled ?? false,
      property: {
        id: propertyRow!.id,
        title: propertyRow!.title,
        status: propertyRow!.status,
        marketplaceVisible: propertyRow!.marketplaceVisible,
        transactionType: propertyRow!.transactionType,
        propertyType: propertyRow!.propertyType,
        price: propertyRow!.price,
      },
      savedSearch: { id: saved!.id, email: saved!.email, status: saved!.status, criteria },
    });

    console.log("--- live trace: public eligibility ---");
    console.log({
      snapshot,
      isPubliclyEligible: snapshot ? isPropertyPubliclyEligible(snapshot) : false,
    });

    console.log("--- live trace: computeMatch (saved search vs property) ---");
    console.log({
      threshold: MARKETPLACE_SAVED_SEARCH_ALERT_THRESHOLD,
      hardPass: match.hardPass,
      score: match.score,
      mismatches: match.mismatches,
      unknowns: match.unknowns,
      criteria: match.criteria.map((c) => ({
        key: c.key,
        status: c.status,
        detail: c.detail,
      })),
    });

    const before = snapshot;
    const sentDirect = await notifyMarketplaceSavedSearchesForProperty(org!.id, propertyRow!.id, db);
    console.log("--- live trace: notifyMarketplaceSavedSearchesForProperty ---", { sent: sentDirect });

    await maybeNotifySavedSearchAlertsOnEligibilityChange(
      org!.id,
      propertyRow!.id,
      before && isPropertyPubliclyEligible(before) ? before : null,
      snapshot,
      db,
    );
    console.log("--- live trace: maybeNotify (synthetic transition) finished ---");

    await client.end();
  });

  it.skipIf(!process.env.TRACE_PHASE_5B)(
    "phase 5b: confirm active search, draft→active transition, dev-outbox match email (reverts DB)",
    async () => {
      vi.stubEnv("NODE_ENV", "development");
      resetEnvCache();

      const client = postgres(process.env.DATABASE_URL!, { max: 1 });
      const db = drizzle(client, { schema }) as unknown as Database;

      const [org] = await db
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.slug, ORG_SLUG))
        .limit(1);
      const [propertyRow] = await db
        .select()
        .from(properties)
        .where(
          and(eq(properties.organizationId, org!.id), ilike(properties.title, `%${TITLE_NEEDLE}%`)),
        )
        .limit(1);
      const [saved] = await db
        .select()
        .from(marketplaceSavedSearches)
        .where(eq(marketplaceSavedSearches.email, SEARCH_EMAIL.toLowerCase()))
        .limit(1);

      expect(saved!.status).toBe("active");

      const originalStatus = propertyRow!.status;
      const originalCriteria = saved!.criteria;
      const originalVisible = propertyRow!.marketplaceVisible;

      const matchingCriteria = {
        ...parseSavedSearchCriteria(originalCriteria),
        desiredTransactionType: propertyRow!.transactionType,
        propertyTypes: propertyRow!.propertyType ? [propertyRow!.propertyType] : [],
      };

      await db
        .delete(marketplaceSavedSearchAlerts)
        .where(
          and(
            eq(marketplaceSavedSearchAlerts.savedSearchId, saved!.id),
            eq(marketplaceSavedSearchAlerts.propertyId, propertyRow!.id),
          ),
        );

      try {
        await db
          .update(marketplaceSavedSearches)
          .set({ criteria: matchingCriteria })
          .where(eq(marketplaceSavedSearches.id, saved!.id));

        await db
          .update(properties)
          .set({ status: "draft", marketplaceVisible: true })
          .where(eq(properties.id, propertyRow!.id));

        const before = await loadPropertyPublicSnapshot(org!.id, propertyRow!.id, db);
        expect(before && isPropertyPubliclyEligible(before)).toBe(false);

        await db
          .update(properties)
          .set({ status: "active" })
          .where(eq(properties.id, propertyRow!.id));

        const after = await loadPropertyPublicSnapshot(org!.id, propertyRow!.id, db);
        expect(after && isPropertyPubliclyEligible(after)).toBe(true);

        await maybeNotifySavedSearchAlertsOnEligibilityChange(
          org!.id,
          propertyRow!.id,
          before,
          after,
          db,
        );

        const outboxPath = path.join(process.cwd(), ".data", "dev-outbox.jsonl");
        const raw = await readFile(outboxPath, "utf8");
        const lines = raw.trim().split("\n").filter(Boolean);
        const matchLine = lines.find((line) => {
          try {
            const entry = JSON.parse(line) as { subject?: string; to?: string };
            return (
              entry.to === SEARCH_EMAIL.toLowerCase() &&
              typeof entry.subject === "string" &&
              entry.subject.startsWith("New listing match:")
            );
          } catch {
            return false;
          }
        });

        expect(matchLine).toBeTruthy();
        const entry = JSON.parse(matchLine!) as { subject: string; text: string };
        console.log("--- phase 5b: dev-outbox match entry ---");
        console.log(JSON.stringify(entry, null, 2));
        expect(entry.text).toMatch(/\d+% match/);
      } finally {
        await db
          .update(properties)
          .set({ status: originalStatus, marketplaceVisible: originalVisible })
          .where(eq(properties.id, propertyRow!.id));
        await db
          .update(marketplaceSavedSearches)
          .set({ criteria: originalCriteria })
          .where(eq(marketplaceSavedSearches.id, saved!.id));
        await client.end();
      }
    },
  );

  it.skipIf(!process.env.TRACE_SEND_PROBE)(
    "probes end-to-end send when status=active and criteria include apartment (reverts DB)",
    async () => {
      vi.stubEnv("NODE_ENV", "development");
      resetEnvCache();
      const client = postgres(process.env.DATABASE_URL!, { max: 1 });
      const db = drizzle(client, { schema }) as unknown as Database;

      const [org] = await db
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.slug, ORG_SLUG))
        .limit(1);
      const [propertyRow] = await db
        .select()
        .from(properties)
        .where(
          and(eq(properties.organizationId, org!.id), ilike(properties.title, `%${TITLE_NEEDLE}%`)),
        )
        .limit(1);
      const [saved] = await db
        .select()
        .from(marketplaceSavedSearches)
        .where(eq(marketplaceSavedSearches.email, SEARCH_EMAIL.toLowerCase()))
        .limit(1);

      const originalStatus = propertyRow!.status;
      const originalCriteria = saved!.criteria;

      try {
        await db
          .update(properties)
          .set({ status: "active" })
          .where(eq(properties.id, propertyRow!.id));

        await db
          .update(marketplaceSavedSearches)
          .set({
            criteria: {
              ...parseSavedSearchCriteria(originalCriteria),
              desiredTransactionType: "rent",
              propertyTypes: ["apartment"],
            },
          })
          .where(eq(marketplaceSavedSearches.id, saved!.id));

        const sent = await notifyMarketplaceSavedSearchesForProperty(org!.id, propertyRow!.id, db);
        console.log("--- live probe: notify sent ---", { sent });
        expect(sent).toBeGreaterThanOrEqual(1);
      } finally {
        await db
          .update(properties)
          .set({ status: originalStatus })
          .where(eq(properties.id, propertyRow!.id));
        await db
          .update(marketplaceSavedSearches)
          .set({ criteria: originalCriteria })
          .where(eq(marketplaceSavedSearches.id, saved!.id));
        await client.end();
      }
    },
  );
});
