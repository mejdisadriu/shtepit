import "server-only";

import { z } from "zod";

import { searchClientsQuick } from "@/lib/crm/queries/clients";
import { registerTool } from "@/lib/ai/tools/registry";
import type { ToolExecutionContext } from "@/lib/ai/tools/types";

const inputSchema = z.object({
  query: z.string().trim().min(1).max(120),
  limit: z.number().int().min(1).max(25).optional().default(8),
});

const outputSchema = z.object({
  clients: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      stage: z.string(),
      email: z.string().nullable(),
    }),
  ),
  total: z.number().int(),
});

const inputJsonSchema = {
  type: "object",
  properties: {
    query: { type: "string", description: "Name, email, or phone fragment to search" },
    limit: { type: "integer", minimum: 1, maximum: 25 },
  },
  required: ["query"],
  additionalProperties: false,
} as const;

export function registerSearchClientsTool(): void {
  registerTool({
    name: "search_clients",
    description:
      "Search clients and leads in the current organization by name, email, or phone.",
    inputSchema,
    outputSchema,
    inputJsonSchema,
    permissions: ["client:read"],
    async execute(ctx: ToolExecutionContext, input: z.infer<typeof inputSchema>) {
      const orgId = ctx.org.organization.id;
      const clients = await searchClientsQuick(orgId, input.query, input.limit);
      return { clients, total: clients.length };
    },
  });
}
