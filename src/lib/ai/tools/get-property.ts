import "server-only";

import { z } from "zod";

import { getPropertyById } from "@/lib/properties/queries/properties";
import { registerTool } from "@/lib/ai/tools/registry";
import type { ToolExecutionContext } from "@/lib/ai/tools/types";

const inputSchema = z.object({
  property_id: z.string().uuid(),
});

const outputSchema = z.object({
  property: z
    .object({
      id: z.string().uuid(),
      title: z.string(),
      status: z.string(),
      transactionType: z.string(),
      price: z.string().nullable(),
      currency: z.string(),
      city: z.string().nullable(),
      neighborhood: z.string().nullable(),
      propertyType: z.string().nullable(),
      bedrooms: z.number().nullable(),
      marketplaceVisible: z.boolean(),
      description: z.string().nullable(),
    })
    .nullable(),
});

const inputJsonSchema = {
  type: "object",
  properties: {
    property_id: { type: "string", format: "uuid", description: "Property listing id" },
  },
  required: ["property_id"],
  additionalProperties: false,
} as const;

export function registerGetPropertyTool(): void {
  registerTool({
    name: "get_property",
    description: "Fetch one property listing by id within the current organization.",
    inputSchema,
    outputSchema,
    inputJsonSchema,
    permissions: ["property:read"],
    async execute(ctx: ToolExecutionContext, input: z.infer<typeof inputSchema>) {
      const orgId = ctx.org.organization.id;
      const row = await getPropertyById(orgId, input.property_id);
      if (!row) {
        return { property: null };
      }

      return {
        property: {
          id: row.id,
          title: row.title,
          status: row.status,
          transactionType: row.transactionType,
          price: row.price,
          currency: row.currency,
          city: row.city,
          neighborhood: row.neighborhood,
          propertyType: row.propertyType,
          bedrooms: row.bedrooms,
          marketplaceVisible: row.marketplaceVisible,
          description: row.description,
        },
      };
    },
  });
}
