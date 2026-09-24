import "server-only";

import { z } from "zod";

import { getDealById, searchDealsForAi } from "@/lib/deals/queries/deals";
import { registerTool } from "@/lib/ai/tools/registry";
import { uuidField } from "@/lib/ai/tools/schemas";
import type { ToolExecutionContext } from "@/lib/ai/tools/types";
import { DEAL_STATUSES, DEAL_STATUS_LABELS, type DealStatus } from "@/lib/deals/domain";

const getDealOutput = z.object({
  deal: z
    .object({
      id: z.string().uuid(),
      status: z.string(),
      transactionType: z.string(),
      agreedPrice: z.string().nullable(),
      currency: z.string(),
      commissionAmount: z.string().nullable(),
      clientId: z.string().uuid(),
      clientName: z.string(),
      propertyId: z.string().uuid(),
      propertyTitle: z.string(),
      assignedAgentName: z.string().nullable(),
    })
    .nullable(),
});

export function registerGetDealTool(): void {
  registerTool({
    name: "get_deal",
    description: "Fetch one deal by id in the current organization.",
    inputSchema: z.object({ deal_id: uuidField }),
    outputSchema: getDealOutput,
    inputJsonSchema: {
      type: "object",
      properties: { deal_id: { type: "string", format: "uuid" } },
      required: ["deal_id"],
      additionalProperties: false,
    },
    permissions: ["deal:read"],
    async execute(ctx: ToolExecutionContext, input: { deal_id: string }) {
      const row = await getDealById(ctx.org.organization.id, input.deal_id);
      if (!row) return { deal: null };
      return {
        deal: {
          id: row.id,
          status: DEAL_STATUS_LABELS[row.status],
          transactionType: row.transactionType,
          agreedPrice: row.agreedPrice,
          currency: row.currency,
          commissionAmount: row.commissionAmount,
          clientId: row.clientId,
          clientName: row.clientName,
          propertyId: row.propertyId,
          propertyTitle: row.propertyTitle,
          assignedAgentName: row.assignedAgentName,
        },
      };
    },
  });
}

const searchOutput = z.object({
  deals: z.array(
    z.object({
      id: z.string().uuid(),
      status: z.string(),
      clientName: z.string(),
      propertyTitle: z.string(),
      commissionAmount: z.string().nullable(),
      currency: z.string(),
    }),
  ),
});

export function registerSearchDealsTool(): void {
  registerTool({
    name: "search_deals",
    description: "Search deals by client or property name, optionally filter by status.",
    inputSchema: z.object({
      query: z.string().trim().optional(),
      status: z.enum(DEAL_STATUSES).optional(),
      limit: z.number().int().min(1).max(25).optional().default(10),
    }),
    outputSchema: searchOutput,
    inputJsonSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        status: { type: "string", enum: [...DEAL_STATUSES] },
        limit: { type: "integer", minimum: 1, maximum: 25 },
      },
      additionalProperties: false,
    },
    permissions: ["deal:read"],
    async execute(ctx, input) {
      const items = await searchDealsForAi(ctx.org.organization.id, input);
      return {
        deals: items.map((d) => ({
          id: d.id,
          status: DEAL_STATUS_LABELS[d.status as DealStatus],
          clientName: d.clientName,
          propertyTitle: d.propertyTitle,
          commissionAmount: d.commissionAmount,
          currency: d.currency,
        })),
      };
    },
  });
}
