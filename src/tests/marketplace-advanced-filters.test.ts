import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { searchPublicListings } from "@/lib/marketplace/queries";
import {
  memberships,
  organizationMarketplaceSettings,
  organizations,
  properties,
  users,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { marketplaceListQuerySchema } from "@/lib/validation/marketplace";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

const ORG = "org_mkt_adv";
const USER = "user_mkt_adv";

beforeAll(async () => {
  harness = await createTestDatabase();
  const { db } = harness;

  await db.insert(users).values({ id: USER, name: "Agent", email: "adv-filter@test.com" });
  await db.insert(organizations).values({ id: ORG, name: "Adv Agency", slug: "adv-agency" });
  await db.insert(memberships).values({
    id: "mem_adv",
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
        id: "00000000-0000-4000-8000-000000000801",
        organizationId: ORG,
        title: "Large furnished",
        status: "active",
        transactionType: "sale",
        price: "200000",
        sizeSqm: "120",
        furnished: true,
        amenities: ["garage", "elevator"],
        city: "Prishtina",
        marketplaceVisible: true,
        listingModerationStatus: "approved",
        publishedAt: new Date(),
        createdById: USER,
      },
      {
        id: "00000000-0000-4000-8000-000000000802",
        organizationId: ORG,
        title: "Compact",
        status: "active",
        transactionType: "sale",
        price: "90000",
        sizeSqm: "45",
        furnished: false,
        amenities: [],
        city: "Prishtina",
        marketplaceVisible: true,
        listingModerationStatus: "approved",
        publishedAt: new Date(),
        createdById: USER,
      },
    ]);
  });
});

afterAll(async () => {
  await harness?.close();
});

describe("marketplace advanced list filters", () => {
  it("filters by size, furnished, and amenities", async () => {
    const query = marketplaceListQuerySchema.parse({
      minSizeSqm: 100,
      furnished: "true",
      amenities: "garage,elevator",
    });
    const result = await searchPublicListings(query, harness.db as never);
    expect(result.total).toBe(1);
    expect(result.items[0]?.title).toBe("Large furnished");
  });

  it("filters by agency slug", async () => {
    const query = marketplaceListQuerySchema.parse({ agencySlug: "adv-agency" });
    const result = await searchPublicListings(query, harness.db as never);
    expect(result.total).toBe(2);
  });
});