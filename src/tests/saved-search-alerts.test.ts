import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import type { Database } from "@/lib/db/client";
import { computeMatch, clientProfileFromSavedSearch, propertyProfileFromRow } from "@/lib/matching/engine";
import { formatMatchExplanationPlain } from "@/lib/marketplace/format-alert-email";
import { notifyMarketplaceSavedSearchesForProperty } from "@/lib/marketplace/saved-search-alerts";
import { MARKETPLACE_SAVED_SEARCH_ALERT_THRESHOLD } from "@/lib/marketplace/saved-search-constants";
import {
  activateSavedSearchForTest,
  createPendingSavedSearchForTest,
} from "@/lib/marketplace/saved-searches";
import {
  marketplaceSavedSearchAlerts,
  memberships,
  organizationMarketplaceSettings,
  organizations,
  properties,
  users,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

const ORG = "org_ss_alert";
const USER = "user_ss_alert";
const PROP = "00000000-0000-4000-8000-000000000301";

beforeAll(async () => {
  harness = await createTestDatabase();
  const { db } = harness;

  await db.insert(users).values({ id: USER, name: "Agent", email: "agent-ss@example.com" });
  await db.insert(organizations).values({ id: ORG, name: "Alert Co", slug: "alert-co" });
  await db.insert(memberships).values({
    id: "mem_ss_alert",
    organizationId: ORG,
    userId: USER,
    role: "owner",
  });

  await runInOrgContext(harness.db, ORG, async (tx) => {
    await tx.insert(organizationMarketplaceSettings).values({
      organizationId: ORG,
      enabled: true,
    });
    await tx.insert(properties).values({
      id: PROP,
      organizationId: ORG,
      title: "Lisbon Apartment",
      status: "active",
      transactionType: "sale",
      price: "350000",
      city: "Lisbon",
      neighborhood: "Alfama",
      propertyType: "apartment",
      bedrooms: 3,
      marketplaceVisible: true,
      publishedAt: new Date(),
      createdById: USER,
    });
  });
});

afterAll(async () => {
  await harness?.close();
});

describe("saved search alert emails", () => {
  it("uses hybrid-v1 scoring with threshold 70", () => {
    const profile = clientProfileFromSavedSearch("search-1", {
      desiredTransactionType: "sale",
      budgetMin: "300000",
      budgetMax: "400000",
      budgetCurrency: "EUR",
      propertyTypes: ["apartment"],
      bedroomsMin: 2,
      bedroomsMax: 4,
      preferredLocations: ["Lisbon"],
      requirements: null,
    });
    const property = propertyProfileFromRow({
      id: PROP,
      status: "active",
      transactionType: "sale",
      price: "350000",
      currency: "EUR",
      propertyType: "apartment",
      bedrooms: 3,
      city: "Lisbon",
      neighborhood: "Alfama",
      addressLine1: null,
      parking: null,
      furnished: false,
      amenities: [],
      sizeSqm: null,
      description: null,
    });

    const result = computeMatch(profile, property);
    expect(result.hardPass).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(MARKETPLACE_SAVED_SEARCH_ALERT_THRESHOLD);

    const text = formatMatchExplanationPlain(result);
    expect(text).toContain("Match score:");
    expect(text).toMatch(/Strengths:/);
  });

  it("records alerts when a newly public property matches", async () => {
    const db = harness.db as unknown as Database;
    const { id } = await createPendingSavedSearchForTest(db, {
      email: "match-me@example.com",
      desiredTransactionType: "sale",
      budgetMin: "300000",
      budgetMax: "400000",
      budgetCurrency: "EUR",
      preferredLocations: ["Lisbon"],
      propertyTypes: ["apartment"],
      bedroomsMin: 2,
      bedroomsMax: null,
      requirements: null,
      website: "",
    });
    await activateSavedSearchForTest(db, id);

    const sent = await notifyMarketplaceSavedSearchesForProperty(ORG, PROP, db);
    expect(sent).toBe(1);

    const alerts = await db
      .select()
      .from(marketplaceSavedSearchAlerts)
      .where(eq(marketplaceSavedSearchAlerts.savedSearchId, id));
    expect(alerts).toHaveLength(1);
    expect(Number(alerts[0]!.score)).toBeGreaterThanOrEqual(70);

    const again = await notifyMarketplaceSavedSearchesForProperty(ORG, PROP, db);
    expect(again).toBe(0);
  });
});
