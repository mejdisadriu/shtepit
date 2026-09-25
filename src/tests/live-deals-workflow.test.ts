/**
 * Live deal workflow: create → negotiate → under contract → close + AI tools.
 *
 *   pnpm verify:deals-workflow
 */
import { and, eq, inArray } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { describe, expect, it } from "vitest";

import type { Database } from "@/lib/db/client";
import { ensureAiToolsRegistered } from "@/lib/ai/tools/index";
import { executeTool } from "@/lib/ai/tools/executor";
import { createDeal, transitionDealStatus } from "@/lib/deals/mutations/deals";
import { getDealById } from "@/lib/deals/queries/deals";
import { clients, deals, memberships, organizations, properties, schema, users } from "@/lib/db/schema";
import type { OrgContext } from "@/lib/authz/guards";
import { parseRole } from "@/lib/authz/roles";

const ORG_SLUG = process.env.VERIFY_DEALS_ORG ?? "kosova-estate";
const live = Boolean(process.env.DATABASE_URL);

describe.skipIf(!live)("live deals workflow (Phase 7)", () => {
  it("creates, advances, closes a deal and runs AI read tools", async () => {
    const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
    const db = drizzle(sql, { schema }) as unknown as Database;

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, ORG_SLUG))
      .limit(1);
    expect(org).toBeTruthy();

    const [member] = await db
      .select({ role: memberships.role, userId: memberships.userId, id: memberships.id })
      .from(memberships)
      .where(
        and(
          eq(memberships.organizationId, org!.id),
          inArray(memberships.role, ["owner", "admin", "manager"]),
        ),
      )
      .limit(1);
    expect(member).toBeTruthy();
    const [user] = await db.select().from(users).where(eq(users.id, member!.userId)).limit(1);

    const managerCtx: OrgContext = {
      user: user!,
      organization: {
        id: org!.id,
        name: org!.name,
        slug: org!.slug,
        logo: org!.logo,
      },
      role: parseRole(member!.role),
      membershipId: member!.id,
    };

    const [client] = await db
      .select({ id: clients.id })
      .from(clients)
      .where(eq(clients.organizationId, org!.id))
      .limit(1);
    const propertyRows = await db
      .select({ id: properties.id, transactionType: properties.transactionType, status: properties.status })
      .from(properties)
      .where(
        and(
          eq(properties.organizationId, org!.id),
          inArray(properties.status, ["active", "reserved", "draft"]),
        ),
      )
      .limit(40);

    let property: (typeof propertyRows)[number] | undefined;
    for (const row of propertyRows) {
      const [closedDeal] = await db
        .select({ id: deals.id })
        .from(deals)
        .where(and(eq(deals.propertyId, row.id), eq(deals.status, "closed")))
        .limit(1);
      if (!closedDeal) {
        property = row;
        break;
      }
    }

    expect(client).toBeTruthy();
    expect(property).toBeTruthy();

    ensureAiToolsRegistered();

    const { id: dealId } = await createDeal(managerCtx, {
      clientId: client!.id,
      propertyId: property!.id,
      transactionType: property!.transactionType as "sale" | "rent",
      currency: "EUR",
      commissionType: "percentage",
      commissionValue: "2.5",
      agreedPrice: "100000",
      assignedAgentId: managerCtx.user.id,
      coAgentId: null,
      referralAgentId: null,
      notes: "Live verification deal",
      expectedCloseDate: null,
    });

    await transitionDealStatus(managerCtx, dealId, { status: "negotiating" });
    await transitionDealStatus(managerCtx, dealId, { status: "under_contract" });
    await transitionDealStatus(managerCtx, dealId, { status: "closed" });

    const deal = await getDealById(org!.id, dealId);
    expect(deal?.status).toBe("closed");

    const [propAfter] = await db
      .select({ status: properties.status })
      .from(properties)
      .where(eq(properties.id, property!.id));
    expect(["sold", "rented"]).toContain(propAfter?.status);

    const getTool = await executeTool({ org: managerCtx }, "get_deal", { deal_id: dealId });
    const searchTool = await executeTool({ org: managerCtx }, "search_deals", {
      query: deal?.clientName?.slice(0, 3) ?? "a",
      limit: 5,
    });

    console.log(
      JSON.stringify(
        {
          dealId,
          status: deal?.status,
          propertyStatus: propAfter?.status,
          get_deal: getTool.result,
          search_deals: searchTool.result,
        },
        null,
        2,
      ),
    );

    expect(getTool.result.ok).toBe(true);
    expect(searchTool.result.ok).toBe(true);

    await sql.end();
  }, 120_000);
});
