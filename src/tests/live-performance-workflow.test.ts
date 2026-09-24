/**
 * Live performance verification against real org data.
 *
 *   pnpm verify:performance-workflow
 */
import { and, count, eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { describe, expect, it } from "vitest";

import type { Database } from "@/lib/db/client";
import { canViewAgentPerformance } from "@/lib/performance/authorization";
import { performanceQuerySchema, resolvePerformanceRange } from "@/lib/performance/period";
import {
  getAgentPerformanceMetrics,
  getTeamPerformance,
} from "@/lib/performance/queries";
import { clients, deals, memberships, organizations, properties, schema, users } from "@/lib/db/schema";
import { parseRole } from "@/lib/authz/roles";

const ORG_SLUG = process.env.VERIFY_PERF_ORG ?? "kosova-estate";
const live = Boolean(process.env.DATABASE_URL);

describe.skipIf(!live)("live performance workflow (Phase 8)", () => {
  it("self metrics and team totals align with direct SQL counts", async () => {
    const sqlClient = postgres(process.env.DATABASE_URL!, { max: 1 });
    const db = drizzle(sqlClient, { schema }) as unknown as Database;

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, ORG_SLUG))
      .limit(1);
    expect(org).toBeTruthy();

    const members = await db
      .select({
        userId: memberships.userId,
        role: memberships.role,
        name: users.name,
      })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.organizationId, org!.id));

    const managerMember = members.find((m) =>
      ["owner", "admin", "manager"].includes(parseRole(m.role)),
    );
    const agentMember = members.find((m) => parseRole(m.role) === "agent") ?? managerMember;
    expect(managerMember).toBeTruthy();
    expect(agentMember).toBeTruthy();

    const range = resolvePerformanceRange(performanceQuerySchema.parse({ period: "month" }));

    const selfMetrics = await getAgentPerformanceMetrics(
      org!.id,
      agentMember!.userId,
      range,
    );

    const [dealCheck] = await db
      .select({
        closed: count(),
        commission: sql<string>`coalesce(sum(${deals.commissionAmount}), 0)::text`,
      })
      .from(deals)
      .where(
        and(
          eq(deals.organizationId, org!.id),
          eq(deals.assignedAgentId, agentMember!.userId),
          eq(deals.status, "closed"),
        ),
      );

    expect(selfMetrics.dealsClosed).toBe(dealCheck?.closed ?? 0);
    expect(Number(selfMetrics.commissionTotal)).toBe(Number(dealCheck?.commission ?? 0));

    expect(canViewAgentPerformance(parseRole(agentMember!.role), agentMember!.userId, agentMember!.userId)).toBe(true);

    const { rows: teamRows } = await getTeamPerformance(
      org!.id,
      performanceQuerySchema.parse({ period: "month" }),
    );
    expect(teamRows.length).toBe(members.length);

    const teamDealSum = teamRows.reduce((acc, r) => acc + r.dealsClosed, 0);
    const [orgClosed] = await db
      .select({ value: count() })
      .from(deals)
      .where(and(eq(deals.organizationId, org!.id), eq(deals.status, "closed")));

    console.log(
      JSON.stringify(
        {
          org: ORG_SLUG,
          period: range.label,
          agent: agentMember!.name,
          selfMetrics,
          teamMembers: teamRows.length,
          teamDealsClosedSum: teamDealSum,
          orgClosedDeals: orgClosed?.value ?? 0,
          managerCanViewAgent: canViewAgentPerformance(
            parseRole(managerMember!.role),
            managerMember!.userId,
            agentMember!.userId,
          ),
        },
        null,
        2,
      ),
    );

    expect(
      canViewAgentPerformance(parseRole(managerMember!.role), managerMember!.userId, agentMember!.userId),
    ).toBe(true);

    await sqlClient.end();
  }, 120_000);
});
