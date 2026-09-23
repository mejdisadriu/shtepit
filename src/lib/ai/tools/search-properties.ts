import "server-only";

import { z } from "zod";

import { listProperties } from "@/lib/properties/queries/properties";
import { PROPERTY_STATUSES } from "@/lib/properties/domain";
import { registerTool } from "@/lib/ai/tools/registry";
import type { ToolExecutionContext } from "@/lib/ai/tools/types";

const inputSchema = z.object({
  query: z.string().trim().max(120).optional(),
  status: z.enum(PROPERTY_STATUSES).optional(),
  limit: z.number().int().min(1).max(25).optional().default(10),
});

const outputSchema = z.object({
  properties: z.array(
    z.object({
      id: z.string().uuid(),
      title: z.string(),
      status: z.string(),
      transactionType: z.string(),
      price: z.string().nullable(),
      currency: z.string(),
      city: z.string().nullable(),
      neighborhood: z.string().nullable(),
      propertyType: z.string().nullable(),
    }),
  ),
  total: z.number().int(),
  page: z.number().int(),
});

const inputJsonSchema = {
  type: "object",
  properties: {
    query: { type: "string", description: "Search title, address, city, or neighborhood" },
    status: { type: "string", enum: [...PROPERTY_STATUSES] },
    limit: { type: "integer", minimum: 1, maximum: 25 },
  },
  additionalProperties: false,
} as const;

export function registerSearchPropertiesTool(): void {
  registerTool({
    name: "search_properties",
    description: "Search property listings in the current organization.",
    inputSchema,
    outputSchema,
    inputJsonSchema,
    permissions: ["property:read"],
    async execute(ctx: ToolExecutionContext, input: z.infer<typeof inputSchema>) {
      const orgId = ctx.org.organization.id;
      const pageSize = input.limit ?? 10;
      const result = await listProperties(orgId, {
        q: input.query ?? "",
        status: input.status,
        page: 1,
        pageSize,
        sort: "updated_at",
        dir: "desc",
      });

      return {
        properties: result.items.map((p) => ({
          id: p.id,
          title: p.title,
          status: p.status,
          transactionType: p.transactionType,
          price: p.price,
          currency: p.currency,
          city: p.city,
          neighborhood: p.neighborhood,
          propertyType: p.propertyType,
        })),
        total: result.total,
        page: result.page,
      };
    },
  });
}
