/**
 * Phase 8 performance reporting tests.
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
      return actual.runInOrgContext(testDbRef.db as never, organizationId, fn as never);
    },
  };
});

import { canViewAgentPerformance } from "@/lib/performance/authorization";
import { performanceQuerySchema, resolvePerformanceRange } from "@/lib/performance/period";
import {
  getAgentPerformanceMetrics,
  getTeamPerformance,
} from "@/lib/performance/queries";
import { clients, deals, memberships, organizations, properties, users } from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

const ORG = "org_perf";
const ORG_B = "org_perf_b";
const AGENT_A = "user_perf_a";
const AGENT_B = "user_perf_b";
const MANAGER = "user_perf_mgr";

beforeAll(async () => {
  harness = await createTestDatabase();
  testDbRef.db = harness.db;

  await harness.db.insert(users).values([
    { id: AGENT_A, name: "Agent A", email: "a@perf.test" },
    { id: AGENT_B, name: "Agent B", email: "b@perf.test" },
    { id: MANAGER, name: "Manager", email: "mgr@perf.test" },
  ]);
  await harness.db.insert(organizations).values([
    { id: ORG, name: "Perf Co", slug: "perf-co" },
    { id: ORG_B, name: "Other", slug: "other-co" },
  ]);
  await harness.db.insert(memberships).values([
    { id: "m_a", organizationId: ORG, userId: AGENT_A, role: "agent" },
    { id: "m_b", organizationId: ORG, userId: AGENT_B, role: "agent" },
    { id: "m_mgr", organizationId: ORG, userId: MANAGER, role: "manager" },
    { id: "m_ob", organizationId: ORG_B, userId: MANAGER, role: "owner" },
  ]);
});

afterAll(async () => {
  await harness?.close();
});

beforeEach(async () => {
  await runInOrgContext(harness.db, ORG, async (tx) => {
    await tx.delete(deals);
    await tx.delete(properties);
    await tx.delete(clients);
  });
});

describe("Phase 8 performance", () => {
  it("aggregates properties, clients, and deals for an agent", async () => {
    const range = resolvePerformanceRange(performanceQuerySchema.parse({ period: "all" }));

    await runInOrgContext(harness.db, ORG, async (tx) => {
      await tx.insert(properties).values([
        {
          organizationId: ORG,
          title: "P1",
          status: "active",
          transactionType: "sale",
          createdById: AGENT_A,
        },
        {
          organizationId: ORG,
          title: "P2",
          status: "sold",
          transactionType: "sale",
          createdById: AGENT_A,
        },
      ]);
      await tx.insert(clients).values([
        {
          organizationId: ORG,
          name: "C1",
          stage: "active",
          createdById: AGENT_A,
          assignedAgentId: AGENT_A,
        },
        {
          organizationId: ORG,
          name: "C2",
          stage: "won",
          createdById: AGENT_B,
          assignedAgentId: AGENT_A,
        },
      ]);
      const [prop] = await tx.select({ id: properties.id }).from(properties).limit(1);
      await tx.insert(deals).values({
        organizationId: ORG,
        clientId: (await tx.select({ id: clients.id }).from(clients).limit(1))[0]!.id,
        propertyId: prop!.id,
        status: "closed",
        transactionType: "sale",
        assignedAgentId: AGENT_A,
        commissionAmount: "1500.00",
        actualCloseDate: "2026-01-15",
        createdById: AGENT_A,
      });
    });

    const metrics = await getAgentPerformanceMetrics(ORG, AGENT_A, range);
    expect(metrics.propertiesRegistered).toBe(2);
    expect(metrics.propertiesByStatus.active).toBe(1);
    expect(metrics.propertiesByStatus.sold).toBe(1);
    expect(metrics.clientsAdded).toBe(1);
    expect(metrics.clientsCurrentlyAssigned).toBe(2);
    expect(metrics.dealsClosed).toBe(1);
    expect(metrics.commissionTotal).toBe("1500.00");
  });

  it("team performance includes every member", async () => {
    const { rows } = await getTeamPerformance(ORG, performanceQuerySchema.parse({ period: "month" }));
    expect(rows.length).toBe(3);
    expect(rows.some((r) => r.userId === AGENT_A)).toBe(true);
    expect(rows.some((r) => r.userId === AGENT_B)).toBe(true);
    expect(rows.some((r) => r.userId === MANAGER)).toBe(true);
  });

  it("scopes metrics to organization", async () => {
    const range = resolvePerformanceRange(performanceQuerySchema.parse({ period: "all" }));
    const metrics = await getAgentPerformanceMetrics(ORG_B, MANAGER, range);
    expect(metrics.propertiesRegistered).toBe(0);
  });

  it("permission boundaries for viewing agent stats", () => {
    expect(canViewAgentPerformance("agent", AGENT_A, AGENT_A)).toBe(true);
    expect(canViewAgentPerformance("agent", AGENT_A, AGENT_B)).toBe(false);
    expect(canViewAgentPerformance("manager", MANAGER, AGENT_B)).toBe(true);
    expect(canViewAgentPerformance("viewer", AGENT_A, AGENT_A)).toBe(false);
  });
});
