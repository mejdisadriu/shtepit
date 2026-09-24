/**
 * Phase 7 deals — creation, transitions, constraints, permissions, org isolation.
 */
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const testDbRef: { db: import("./helpers/test-db").TestDatabase["db"] | null } = { db: null };

vi.mock("@/lib/db/tenant", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/tenant")>();
  return {
    ...actual,
    withOrgContext: async <T>(
      organizationId: string,
      fn: (tx: import("@/lib/db/tenant").AppTransaction) => Promise<T>,
    ) => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return actual.runInOrgContext(
        testDbRef.db as never,
        organizationId,
        fn as never,
      );
    },
  };
});

import type { OrgContext } from "@/lib/authz/guards";
import { ensureAiToolsRegistered, resetAiToolsBootstrapForTests } from "@/lib/ai/tools/index";
import { executeTool } from "@/lib/ai/tools/executor";
import { clearToolRegistryForTests } from "@/lib/ai/tools/registry";
import { resetAiRateLimitsForTests } from "@/lib/ai/rate-limit";
import * as auditLog from "@/lib/audit/log";
import { createDeal, transitionDealStatus } from "@/lib/deals/mutations/deals";
import { getDealById } from "@/lib/deals/queries/deals";
import { clients, memberships, organizations, properties, users } from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { ConflictError, ForbiddenError } from "@/lib/errors";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

const ORG_A = "org_deals_a";
const ORG_B = "org_deals_b";
const MANAGER = "user_mgr";
const AGENT = "user_agent";

const managerContext: OrgContext = {
  user: {
    id: MANAGER,
    name: "Manager",
    email: "mgr@example.com",
    emailVerified: true,
    image: null,
  },
  organization: { id: ORG_A, name: "A", slug: "agency-a", logo: null },
  role: "manager",
  membershipId: "mem_mgr",
};

const agentContext: OrgContext = {
  ...managerContext,
  user: {
    id: AGENT,
    name: "Agent",
    email: "agent@example.com",
    emailVerified: true,
    image: null,
  },
  role: "agent",
  membershipId: "mem_agent",
};

let clientId: string;
let propertyId: string;

beforeAll(async () => {
  harness = await createTestDatabase();
  testDbRef.db = harness.db;
  await harness.db.insert(users).values([
    { id: MANAGER, name: "Manager", email: "mgr@example.com" },
    { id: AGENT, name: "Agent", email: "agent@example.com" },
  ]);
  await harness.db.insert(organizations).values([
    { id: ORG_A, name: "Agency A", slug: "agency-a" },
    { id: ORG_B, name: "Agency B", slug: "agency-b" },
  ]);
  await harness.db.insert(memberships).values([
    { id: "mem_mgr", organizationId: ORG_A, userId: MANAGER, role: "manager" },
    { id: "mem_agent", organizationId: ORG_A, userId: AGENT, role: "agent" },
    { id: "mem_b", organizationId: ORG_B, userId: MANAGER, role: "owner" },
  ]);
});

afterAll(async () => {
  await harness?.close();
});

beforeEach(async () => {
  vi.spyOn(auditLog, "recordAuditEvent").mockResolvedValue(undefined);
  clientId = await runInOrgContext(harness.db, ORG_A, async (tx) => {
    const [row] = await tx
      .insert(clients)
      .values({
        organizationId: ORG_A,
        name: "Buyer",
        stage: "won",
        assignedAgentId: AGENT,
      })
      .returning({ id: clients.id });
    return row!.id;
  });
  propertyId = await runInOrgContext(harness.db, ORG_A, async (tx) => {
    const [row] = await tx
      .insert(properties)
      .values({
        organizationId: ORG_A,
        title: "Flat 5",
        status: "active",
        transactionType: "sale",
        price: "120000",
        listingAgentId: AGENT,
      })
      .returning({ id: properties.id });
    return row!.id;
  });
});

describe("Phase 7 deals", () => {
  it("creates a deal and computes commission", async () => {
    const { id } = await createDeal(agentContext, {
      clientId,
      propertyId,
      transactionType: "sale",
      currency: "EUR",
      commissionType: "percentage",
      commissionValue: "3",
      agreedPrice: "100000",
      assignedAgentId: AGENT,
      coAgentId: null,
      referralAgentId: null,
      notes: null,
      expectedCloseDate: null,
    });

    const deal = await getDealById(ORG_A, id);
    expect(deal?.commissionAmount).toBe("3000.00");
  });

  it("agent can move to under_contract but not close", async () => {
    const { id } = await createDeal(agentContext, {
      clientId,
      propertyId,
      transactionType: "sale",
      currency: "EUR",
      commissionType: "fixed",
      commissionValue: "5000",
      agreedPrice: "100000",
      assignedAgentId: AGENT,
      coAgentId: null,
      referralAgentId: null,
      notes: null,
      expectedCloseDate: null,
    });

    await transitionDealStatus(agentContext, id, { status: "negotiating" });
    await transitionDealStatus(agentContext, id, { status: "under_contract" });

    await expect(
      transitionDealStatus(agentContext, id, { status: "closed" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("manager close updates property and client", async () => {
    const { id } = await createDeal(agentContext, {
      clientId,
      propertyId,
      transactionType: "sale",
      currency: "EUR",
      commissionType: "percentage",
      commissionValue: "2",
      agreedPrice: "95000",
      assignedAgentId: AGENT,
      coAgentId: null,
      referralAgentId: null,
      notes: null,
      expectedCloseDate: null,
    });

    await transitionDealStatus(managerContext, id, { status: "under_contract" });
    await transitionDealStatus(managerContext, id, { status: "closed" });

    const [prop] = await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx.select().from(properties).where(eq(properties.id, propertyId)),
    );
    const [client] = await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx.select().from(clients).where(eq(clients.id, clientId)),
    );
    expect(prop?.status).toBe("sold");
    expect(client?.stage).toBe("won");
  });

  it("rejects a second closed deal on the same property", async () => {
    const client2 = await runInOrgContext(harness.db, ORG_A, async (tx) => {
      const [row] = await tx
        .insert(clients)
        .values({ organizationId: ORG_A, name: "Other buyer", stage: "offer" })
        .returning({ id: clients.id });
      return row!.id;
    });

    const first = await createDeal(agentContext, {
      clientId,
      propertyId,
      transactionType: "sale",
      currency: "EUR",
      commissionType: "fixed",
      commissionValue: "1000",
      agreedPrice: "80000",
      assignedAgentId: AGENT,
      coAgentId: null,
      referralAgentId: null,
      notes: null,
      expectedCloseDate: null,
    });
    await transitionDealStatus(managerContext, first.id, { status: "closed" });

    const second = await createDeal(agentContext, {
      clientId: client2,
      propertyId,
      transactionType: "sale",
      currency: "EUR",
      commissionType: "fixed",
      commissionValue: "1000",
      agreedPrice: "80000",
      assignedAgentId: AGENT,
      coAgentId: null,
      referralAgentId: null,
      notes: null,
      expectedCloseDate: null,
    });

    await expect(
      transitionDealStatus(managerContext, second.id, { status: "closed" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("scopes getDealById to organization", async () => {
    const { id } = await createDeal(agentContext, {
      clientId,
      propertyId,
      transactionType: "sale",
      currency: "EUR",
      commissionType: "fixed",
      commissionValue: "100",
      agreedPrice: "50000",
      assignedAgentId: AGENT,
      coAgentId: null,
      referralAgentId: null,
      notes: null,
      expectedCloseDate: null,
    });

    expect(await getDealById(ORG_B, id)).toBeNull();
  });

  it("registers AI read tools for deals", async () => {
    clearToolRegistryForTests();
    resetAiToolsBootstrapForTests();
    ensureAiToolsRegistered();
    resetAiRateLimitsForTests();

    const { id } = await createDeal(agentContext, {
      clientId,
      propertyId,
      transactionType: "sale",
      currency: "EUR",
      commissionType: "fixed",
      commissionValue: "100",
      agreedPrice: "50000",
      assignedAgentId: AGENT,
      coAgentId: null,
      referralAgentId: null,
      notes: null,
      expectedCloseDate: null,
    });

    const get = await executeTool({ org: managerContext }, "get_deal", { deal_id: id });
    expect(get.result.ok).toBe(true);

    const search = await executeTool({ org: managerContext }, "search_deals", { query: "Flat" });
    expect(search.result.ok).toBe(true);
  });
});
