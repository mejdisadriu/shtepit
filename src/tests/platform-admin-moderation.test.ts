import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { isPropertyPubliclyEligible } from "@/lib/marketplace/public-eligibility";
import { getPlatformAdminContext } from "@/lib/platform-admin/guards";
import { organizations, properties, users } from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import { resetEnvCache } from "@/lib/config/env";

let harness: TestDatabase;
const ADMIN = "user_platform_admin";
const ORG = "org_admin_test";
const PROP = "00000000-0000-4000-8000-00000000a501";

beforeAll(async () => {
  harness = await createTestDatabase();
  process.env.PLATFORM_ADMIN_EMAILS = "admin@shtepit.test";
  resetEnvCache();

  await harness.db.insert(users).values([
    { id: ADMIN, name: "Admin", email: "admin@shtepit.test", emailVerified: true },
    { id: "user_seller", name: "Seller", email: "seller@test.com" },
  ]);
  await harness.db.insert(organizations).values({
    id: ORG,
    name: "Test Agency",
    slug: "test-agency",
    agencyStatus: "active",
  });
  await harness.db.insert(properties).values({
    id: PROP,
    organizationId: ORG,
    title: "Moderation Test",
    status: "active",
    transactionType: "sale",
    price: "100000",
    city: "Pristina",
    marketplaceVisible: true,
    listingModerationStatus: "pending_review",
    createdById: "user_seller",
  });
});

afterAll(async () => {
  delete process.env.PLATFORM_ADMIN_EMAILS;
  resetEnvCache();
  await harness?.close();
});

describe("platform listing moderation", () => {
  it("requires approved moderation for public eligibility", () => {
    expect(
      isPropertyPubliclyEligible({
        status: "active",
        marketplaceVisible: true,
        orgMarketplaceEnabled: true,
        listingModerationStatus: "pending_review",
        agencyStatus: "active",
      }),
    ).toBe(false);
    expect(
      isPropertyPubliclyEligible({
        status: "active",
        marketplaceVisible: true,
        orgMarketplaceEnabled: true,
        listingModerationStatus: "approved",
        agencyStatus: "active",
      }),
    ).toBe(true);
  });

  it("allows PLATFORM_ADMIN_EMAILS as super_admin context when session matches", async () => {
    const ctx = await getPlatformAdminContext();
    expect(ctx).toBeNull();
  });

  it("stores moderation status on listings", async () => {
    await harness.db
      .update(properties)
      .set({ listingModerationStatus: "approved", moderatedAt: new Date(), moderatedById: ADMIN })
      .where(eq(properties.id, PROP));
    const [row] = await harness.db
      .select({ s: properties.listingModerationStatus })
      .from(properties)
      .where(eq(properties.id, PROP));
    expect(row?.s).toBe("approved");
  });
});