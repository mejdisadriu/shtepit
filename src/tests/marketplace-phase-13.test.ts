import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  getLatestPublicListings,
  getPopularMarketplaceLocations,
  getPublicMarketplaceStats,
} from "@/lib/marketplace/queries";
import {
  memberships,
  organizationMarketplaceSettings,
  organizations,
  properties,
  users,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

const ORG = "org_mkt_p13";
const USER = "user_mkt_p13";

beforeAll(async () => {
  harness = await createTestDatabase();
  const { db } = harness;

  await db.insert(users).values({ id: USER, name: "Agent", email: "p13@test.com" });
  await db.insert(organizations).values({ id: ORG, name: "Agency P13", slug: "agency-p13" });
  await db.insert(memberships).values({
    id: "mem_p13",
    organizationId: ORG,
    userId: USER,
    role: "owner",
  });

  await runInOrgContext(harness.db, ORG, async (tx) => {
    await tx.insert(organizationMarketplaceSettings).values({
      organizationId: ORG,
      enabled: true,
    });
    await tx.insert(properties).values([
      {
        id: "00000000-0000-4000-8000-000000000701",
        organizationId: ORG,
        title: "Lisbon A",
        status: "active",
        transactionType: "sale",
        price: "100000",
        city: "Lisbon",
        country: "Portugal",
        marketplaceVisible: true,
        listingModerationStatus: "approved",
        publishedAt: new Date("2026-01-02"),
        createdById: USER,
      },
      {
        id: "00000000-0000-4000-8000-000000000702",
        organizationId: ORG,
        title: "Lisbon B",
        status: "active",
        transactionType: "rent",
        price: "900",
        city: "Lisbon",
        country: "Portugal",
        marketplaceVisible: true,
        listingModerationStatus: "approved",
        publishedAt: new Date("2026-01-03"),
        createdById: USER,
      },
      {
        id: "00000000-0000-4000-8000-000000000703",
        organizationId: ORG,
        title: "Porto C",
        status: "active",
        transactionType: "rent",
        price: "800",
        city: "Porto",
        country: "Portugal",
        marketplaceVisible: true,
        listingModerationStatus: "approved",
        publishedAt: new Date("2026-01-04"),
        createdById: USER,
      },
    ]);
  });
});

afterAll(async () => {
  await harness?.close();
});

describe("marketplace browse aggregates (Phase 13)", () => {
  it("returns listing and agency counts with neutral trust suffix", async () => {
    const stats = await getPublicMarketplaceStats(harness.db as never);
    expect(stats.listingCount).toBeGreaterThanOrEqual(3);
    expect(stats.agencyCount).toBeGreaterThanOrEqual(1);
    expect(stats.trustSuffix).toBe("on Shtëpit Marketplace");
  });

  it("hides popular locations when fewer than 3 cities", async () => {
    const popular = await getPopularMarketplaceLocations({
      minCities: 3,
      dbOverride: harness.db as never,
    });
    expect(popular).toBeNull();
  });

  it("returns latest listings ordered by published date", async () => {
    const latest = await getLatestPublicListings(2, harness.db as never);
    expect(latest.length).toBe(2);
    expect(latest[0]?.title).toBe("Porto C");
  });
});
