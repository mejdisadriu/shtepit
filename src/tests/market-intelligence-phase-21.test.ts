import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

const testDbRef: { db: import("./helpers/test-db").TestDatabase["db"] | null } = { db: null };

vi.mock("@/lib/db/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/client")>();
  return {
    ...actual,
    getDb: () => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return testDbRef.db as never;
    },
  };
});

vi.mock("@/lib/db/tenant", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/tenant")>();
  return {
    ...actual,
    withOrgContext: async <T>(
      organizationId: string,
      fn: (tx: import("@/lib/db/tenant").AppTransaction) => Promise<T>,
    ) => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return actual.runInOrgContext(testDbRef.db as never, organizationId, fn as never);
    },
    withMarketplacePublicRead: async <T>(
      fn: (tx: import("@/lib/db/tenant").AppTransaction) => Promise<T>,
    ) => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return actual.runInMarketplacePublicRead(testDbRef.db as never, fn as never);
    },
  };
});

import { canReadMarketIntelligence } from "@/lib/market-intelligence/authorization";
import { getPriceInsight } from "@/lib/market-intelligence/comparables";
import {
  comparePriceToAverage,
  IN_LINE_BAND_PERCENT,
  MIN_COMPARABLE_LISTINGS,
} from "@/lib/market-intelligence/domain";
import { getOrgMarketOverview } from "@/lib/market-intelligence/org-overview";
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

const ORG_A = "org_mi_a";
const ORG_B = "org_mi_b";
const USER_A = "user_mi_a";
const AGENT = "user_mi_agent";

const P1 = "00000000-0000-4000-8000-000000000701";
const P2 = "00000000-0000-4000-8000-000000000702";
const P3 = "00000000-0000-4000-8000-000000000703";
const P_PRIVATE = "00000000-0000-4000-8000-000000000704";
const P_USD = "00000000-0000-4000-8000-000000000705";
const P_TWO_ONLY = "00000000-0000-4000-8000-000000000706";

async function seedPublicListing(
  orgId: string,
  id: string,
  opts: {
    city: string;
    neighborhood?: string;
    price: string;
    currency?: string;
    visible?: boolean;
    status?: string;
    orgEnabled?: boolean;
  },
) {
  await runInOrgContext(harness.db, orgId, async (tx) => {
    await tx.insert(properties).values({
      id,
      organizationId: orgId,
      title: `Listing ${id.slice(-3)}`,
      status: opts.status ?? "active",
      transactionType: "sale",
      propertyType: "apartment",
      price: opts.price,
      currency: opts.currency ?? "EUR",
      city: opts.city,
      neighborhood: opts.neighborhood ?? null,
      sizeSqm: "100",
      marketplaceVisible: opts.visible ?? true,
      listingModerationStatus: "approved",
      listingAgentId: USER_A,
      createdById: USER_A,
    });
  });

  if (opts.orgEnabled !== false) {
    const existing = await harness.db
      .select()
      .from(organizationMarketplaceSettings)
      .where(eq(organizationMarketplaceSettings.organizationId, orgId))
      .limit(1);
    if (existing.length === 0) {
      await harness.db.insert(organizationMarketplaceSettings).values({
        organizationId: orgId,
        enabled: true,
        showAgencyName: true,
        showLogo: true,
      });
    }
  }
}

beforeAll(async () => {
  harness = await createTestDatabase();
  testDbRef.db = harness.db;

  await harness.db.insert(users).values([
    { id: USER_A, name: "Agent A", email: "a@mi.test" },
    { id: AGENT, name: "Agent", email: "agent@mi.test" },
  ]);

  await harness.db.insert(organizations).values([
    { id: ORG_A, name: "MI A", slug: "mi-a" },
    { id: ORG_B, name: "MI B", slug: "mi-b" },
  ]);

  await harness.db.insert(memberships).values([
    { id: "mem_a", organizationId: ORG_A, userId: USER_A, role: "owner" },
    { id: "mem_b_agent", organizationId: ORG_B, userId: USER_A, role: "owner" },
    { id: "mem_agent", organizationId: ORG_A, userId: AGENT, role: "agent" },
  ]);

  await harness.db.insert(organizationMarketplaceSettings).values([
    { organizationId: ORG_A, enabled: true, showAgencyName: true, showLogo: true },
    { organizationId: ORG_B, enabled: true, showAgencyName: true, showLogo: true },
  ]);

  await seedPublicListing(ORG_A, P1, { city: "Pristina", price: "100000" });
  await seedPublicListing(ORG_A, P2, { city: "Pristina", price: "110000" });
  await seedPublicListing(ORG_B, P3, { city: "Pristina", price: "120000" });

  await seedPublicListing(ORG_A, P_PRIVATE, {
    city: "Pristina",
    price: "500000",
    visible: false,
  });

  await seedPublicListing(ORG_A, P_USD, {
    city: "Pristina",
    price: "200000",
    currency: "USD",
  });

  await seedPublicListing(ORG_A, P_TWO_ONLY, { city: "Peja", price: "80000" });
  await seedPublicListing(ORG_B, "00000000-0000-4000-8000-000000000707", {
    city: "Peja",
    price: "90000",
  });
});

afterAll(async () => {
  await harness?.close();
});

describe("market intelligence domain", () => {
  it("treats ±5% as in line", () => {
    expect(comparePriceToAverage(105, 100).kind).toBe("inline");
    expect(comparePriceToAverage(94, 100).kind).toBe("below");
    expect(comparePriceToAverage(106, 100).kind).toBe("above");
    expect(IN_LINE_BAND_PERCENT).toBe(5);
  });
});

describe("comparable pricing (Phase 21)", () => {
  it("averages public marketplace listings across orgs with same currency", async () => {
    const insight = await getPriceInsight({
      city: "Pristina",
      propertyType: "apartment",
      transactionType: "sale",
      currency: "EUR",
      price: "115000",
    });

    expect(insight.ready).toBe(true);
    expect(insight.city).not.toBeNull();
    if (insight.city && "sampleSize" in insight.city) {
      expect(insight.city.sampleSize).toBeGreaterThanOrEqual(MIN_COMPARABLE_LISTINGS);
      expect(insight.city.avgPrice).toBe(110000);
      expect(insight.city.avgPricePerSqm).toBe(1100);
      expect(insight.city.comparison).toBe("inline");
    }
  });

  it("excludes non-public and other currencies", async () => {
    const insight = await getPriceInsight({
      city: "Pristina",
      propertyType: "apartment",
      transactionType: "sale",
      currency: "USD",
      price: "200000",
    });

    expect(insight.ready).toBe(true);
    if (insight.city && "notEnoughData" in insight.city) {
      expect(insight.city.notEnoughData).toBe(true);
    } else if (insight.city && "sampleSize" in insight.city) {
      expect(insight.city.sampleSize).toBeLessThan(MIN_COMPARABLE_LISTINGS);
    }
  });

  it("returns not enough data below minimum sample size", async () => {
    const insight = await getPriceInsight({
      city: "Peja",
      propertyType: "apartment",
      transactionType: "sale",
      currency: "EUR",
    });

    expect(insight.city).not.toBeNull();
    expect(insight.city && "notEnoughData" in insight.city && insight.city.notEnoughData).toBe(true);
  });

  it("excludes subject property from comparables", async () => {
    const insight = await getPriceInsight({
      city: "Pristina",
      propertyType: "apartment",
      transactionType: "sale",
      currency: "EUR",
      excludePropertyId: P1,
    });

    expect(insight.city && "notEnoughData" in insight.city && insight.city.notEnoughData).toBe(true);
  });

  it("builds org overview from active segments only", async () => {
    const rows = await getOrgMarketOverview(ORG_A);
    expect(rows.some((r) => r.city === "Pristina" && r.propertyType === "apartment")).toBe(true);
    const pristina = rows.find((r) => r.city === "Pristina" && !r.neighborhood);
    expect(pristina?.notEnoughData).toBe(false);
    expect(pristina?.avgPrice).toBe(110000);
  });

  it("enforces market intelligence permission by role", () => {
    expect(canReadMarketIntelligence("agent")).toBe(true);
    expect(canReadMarketIntelligence("viewer")).toBe(false);
    expect(canReadMarketIntelligence("assistant")).toBe(false);
  });
});

describe("Phase 21 manual verification (automated)", () => {
  it("create/detail style insight with real averages or not-enough-data", async () => {
    const rich = await getPriceInsight({
      city: "Pristina",
      propertyType: "apartment",
      transactionType: "sale",
      currency: "EUR",
      price: "110000",
    });
    expect(rich.ready).toBe(true);
    if (rich.city && "avgPrice" in rich.city) {
      expect(rich.city.avgPrice).toBe(110000);
      expect(rich.city.comparison).toBe("inline");
    }

    const sparse = await getPriceInsight({
      city: "Peja",
      propertyType: "apartment",
      transactionType: "sale",
      currency: "EUR",
    });
    expect(sparse.city && "notEnoughData" in sparse.city!).toBe(true);

    const overview = await getOrgMarketOverview(ORG_A);
    expect(overview.length).toBeGreaterThan(0);
  });
});
