/**
 * Guest pool org must never expose one private seller's listings to another.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { GUEST_LISTINGS_ORG_ID } from "@/lib/properties/guest-listings-config";
import { listProperties, getPropertyById } from "@/lib/properties/queries/properties";
import * as tenant from "@/lib/db/tenant";
import { memberships, organizations, properties, users } from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import { runInOrgContext } from "@/lib/db/tenant";

let harness: TestDatabase;

const SELLER_A = "user_seller_a";
const SELLER_B = "user_seller_b";
const PROP_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const PROP_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const defaultQuery = {
  page: 1,
  pageSize: 25,
  sort: "updated_at" as const,
  dir: "desc" as const,
  q: "",
};

beforeAll(async () => {
  harness = await createTestDatabase();
  await harness.db.insert(organizations).values({
    id: GUEST_LISTINGS_ORG_ID,
    name: "Guest pool",
    slug: "shtepit-guest-listings",
    metadata: JSON.stringify({ kind: "guest-listings-pool" }),
  });
  await harness.db.insert(users).values([
    { id: SELLER_A, name: "Seller A", email: "a@shtepit.test" },
    { id: SELLER_B, name: "Seller B", email: "b@shtepit.test" },
  ]);
  await harness.db.insert(memberships).values([
    {
      id: "mem_guest_a",
      organizationId: GUEST_LISTINGS_ORG_ID,
      userId: SELLER_A,
      role: "agent",
    },
    {
      id: "mem_guest_b",
      organizationId: GUEST_LISTINGS_ORG_ID,
      userId: SELLER_B,
      role: "agent",
    },
  ]);

  await runInOrgContext(harness.db, GUEST_LISTINGS_ORG_ID, async (tx) => {
    await tx.insert(properties).values([
      {
        id: PROP_A,
        organizationId: GUEST_LISTINGS_ORG_ID,
        title: "A flat",
        status: "active",
        transactionType: "sale",
        price: "90000",
        city: "Prishtinë",
        createdById: SELLER_A,
        marketplaceVisible: true,
      },
      {
        id: PROP_B,
        organizationId: GUEST_LISTINGS_ORG_ID,
        title: "B house",
        status: "active",
        transactionType: "rent",
        price: "450",
        city: "Prizren",
        createdById: SELLER_B,
        marketplaceVisible: true,
      },
    ]);
  });
});

afterAll(async () => {
  await harness?.close();
});

vi.mock("@/lib/db/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/client")>();
  return {
    ...actual,
    getDb: () => {
      if (!harness?.db) throw new Error("test db not ready");
      return harness.db as never;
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
      if (!harness?.db) throw new Error("test db not ready");
      return actual.runInOrgContext(harness.db as never, organizationId, fn as never);
    },
  };
});

describe("guest pool property isolation", () => {
  it("listProperties returns empty without scopedToUserId (no cross-seller leak)", async () => {
    const withOrgSpy = vi.spyOn(tenant, "withOrgContext");

    const result = await listProperties(GUEST_LISTINGS_ORG_ID, defaultQuery);

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(withOrgSpy).not.toHaveBeenCalled();

    withOrgSpy.mockRestore();
  });

  it("listProperties scoped to seller A excludes seller B rows", async () => {
    const result = await listProperties(GUEST_LISTINGS_ORG_ID, defaultQuery, {
      scopedToUserId: SELLER_A,
    });

    expect(result.total).toBe(1);
    expect(result.items.map((r) => r.id)).toEqual([PROP_A]);
  });

  it("getPropertyById hides other sellers rows even when id is known", async () => {
    const own = await getPropertyById(GUEST_LISTINGS_ORG_ID, PROP_A, {
      scopedToUserId: SELLER_A,
    });
    const foreign = await getPropertyById(GUEST_LISTINGS_ORG_ID, PROP_B, {
      scopedToUserId: SELLER_A,
    });
    const unscoped = await getPropertyById(GUEST_LISTINGS_ORG_ID, PROP_B);

    expect(own?.id).toBe(PROP_A);
    expect(foreign).toBeNull();
    expect(unscoped).toBeNull();
  });

  it("database still holds both listings under guest org", async () => {
    const rows = await runInOrgContext(harness.db, GUEST_LISTINGS_ORG_ID, async (tx) =>
      tx.select({ id: properties.id }).from(properties),
    );
    expect(rows.map((r) => r.id).sort()).toEqual([PROP_A, PROP_B].sort());
  });
});
