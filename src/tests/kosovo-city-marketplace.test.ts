import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { searchPublicListings } from "@/lib/marketplace/queries";
import {
  memberships,
  organizationMarketplaceSettings,
  organizations,
  properties,
  users,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import { marketplaceListQuerySchema } from "@/lib/validation/marketplace";

let harness: TestDatabase;

const ORG = "org_city_filter";
const USER = "user_city_filter";
const LISTING_PRISHTINE = "00000000-0000-4000-8000-00000000c001";
const LISTING_PRIZREN = "00000000-0000-4000-8000-00000000c002";

beforeAll(async () => {
  harness = await createTestDatabase();
  await harness.db.insert(users).values({ id: USER, name: "Agent", email: "city@test.com" });
  await harness.db.insert(organizations).values({ id: ORG, name: "City Co", slug: "city-co" });
  await harness.db.insert(memberships).values({
    id: "mem_city",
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
        id: LISTING_PRISHTINE,
        organizationId: ORG,
        title: "Prishtinë flat",
        status: "active",
        transactionType: "sale",
        price: "120000",
        city: "Prishtinë",
        marketplaceVisible: true,
        listingModerationStatus: "approved",
        publishedAt: new Date(),
        createdById: USER,
      },
      {
        id: LISTING_PRIZREN,
        organizationId: ORG,
        title: "Prizren house",
        status: "active",
        transactionType: "sale",
        price: "95000",
        city: "Prizren",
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

describe("marketplace city filter matches canonical registration values", () => {
  it("returns only listings in the selected municipality", async () => {
    const query = marketplaceListQuerySchema.parse({ city: "Prishtinë", page: 1, pageSize: 24 });
    const result = await searchPublicListings(query, harness.db as never);

    expect(result.items.map((i) => i.id)).toEqual([LISTING_PRISHTINE]);
  });

  it("still finds legacy spellings until migration via sqlCityMatches", async () => {
    await runInOrgContext(harness.db, ORG, async (tx) => {
      await tx
        .update(properties)
        .set({ city: "Pristina" })
        .where(eq(properties.id, LISTING_PRISHTINE));
    });

    const query = marketplaceListQuerySchema.parse({ city: "Prishtinë", page: 1, pageSize: 24 });
    const result = await searchPublicListings(query, harness.db as never);
    expect(result.items.map((i) => i.id)).toContain(LISTING_PRISHTINE);

    await runInOrgContext(harness.db, ORG, async (tx) => {
      await tx
        .update(properties)
        .set({ city: "Prishtinë" })
        .where(eq(properties.id, LISTING_PRISHTINE));
    });
  });
});
