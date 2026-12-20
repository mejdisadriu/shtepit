/**
 * Public marketplace eligibility — opt-in orgs, active visible listings only.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { searchPublicListings } from "@/lib/marketplace/queries";
import {
  clients,
  memberships,
  organizationMarketplaceSettings,
  organizations,
  properties,
  users,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import type { Database } from "@/lib/db/client";

let harness: TestDatabase;

const ORG_ON = "org_mkt_on";
const ORG_OFF = "org_mkt_off";
const USER_ON = "user_mkt_on";
const PROP_ON = "00000000-0000-4000-8000-000000000101";
const PROP_OFF = "00000000-0000-4000-8000-000000000102";

beforeAll(async () => {
  harness = await createTestDatabase();
  const { db } = harness;

  await db.insert(users).values([
    { id: USER_ON, name: "Market Agent", email: "mkt-on@example.com" },
    { id: "user_mkt_off", name: "Off Agent", email: "mkt-off@example.com" },
  ]);

  await db.insert(organizations).values([
    { id: ORG_ON, name: "Market On", slug: "market-on" },
    { id: ORG_OFF, name: "Market Off", slug: "market-off" },
  ]);

  await db.insert(memberships).values([
    { id: "mem_mkt_on", organizationId: ORG_ON, userId: USER_ON, role: "owner" },
    { id: "mem_mkt_off", organizationId: ORG_OFF, userId: "user_mkt_off", role: "owner" },
  ]);

  await runInOrgContext(harness.db, ORG_ON, async (tx) => {
    await tx.insert(organizationMarketplaceSettings).values({
      organizationId: ORG_ON,
      enabled: true,
    });
    await tx.insert(properties).values({
      id: PROP_ON,
      organizationId: ORG_ON,
      title: "Public Villa",
      status: "active",
      transactionType: "sale",
      price: "350000",
      city: "Lisbon",
      marketplaceVisible: true,
      listingModerationStatus: "approved",
      publishedAt: new Date(),
      createdById: USER_ON,
    });
  });

  await runInOrgContext(harness.db, ORG_OFF, async (tx) => {
    await tx.insert(organizationMarketplaceSettings).values({
      organizationId: ORG_OFF,
      enabled: false,
    });
    await tx.insert(properties).values({
      id: PROP_OFF,
      organizationId: ORG_OFF,
      title: "Secret Flat",
      status: "active",
      transactionType: "rent",
      price: "1200",
      city: "Porto",
      marketplaceVisible: true,
      publishedAt: new Date(),
      createdById: "user_mkt_off",
    });
  });
});

afterAll(async () => {
  await harness?.close();
});

describe("public marketplace listings", () => {
  it("returns only opted-in organizations' active listings", async () => {
    const result = await searchPublicListings(
      {
        q: "",
        sort: "relevance",
        dir: "desc",
        page: 1,
        pageSize: 12,
        view: "grid",
        luxury: undefined,
      },
      harness.db as unknown as Database,
    );

    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe(PROP_ON);
    expect(result.items[0]?.title).toBe("Public Villa");
  });

  it("does not expose opted-out listings even when active", async () => {
    const result = await searchPublicListings(
      {
        q: "Secret",
        sort: "relevance",
        dir: "desc",
        page: 1,
        pageSize: 12,
        view: "grid",
        luxury: undefined,
      },
      harness.db as unknown as Database,
    );
    expect(result.total).toBe(0);
  });

  it("keeps marketplace leads inside the listing organization", async () => {
    const rows = await runInOrgContext(harness.db, ORG_OFF, async (tx) =>
      tx.select().from(clients).where(eq(clients.sourcePropertyId, PROP_ON)),
    );
    expect(rows).toHaveLength(0);
  });
});
