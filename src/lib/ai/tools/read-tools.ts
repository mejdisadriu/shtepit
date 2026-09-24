import "server-only";

import { z } from "zod";

import { getClientById } from "@/lib/crm/queries/clients";
import { listMatchesForClient, listMatchesForProperty } from "@/lib/matching/queries";
import { registerTool } from "@/lib/ai/tools/registry";
import { buildPropertyMatchCards } from "@/lib/ai/tools/match-cards";
import { matchSummarySchema, propertyMatchCardSchema, uuidField } from "@/lib/ai/tools/schemas";
import type { ToolExecutionContext } from "@/lib/ai/tools/types";
import { STAGE_LABELS, type Stage } from "@/lib/crm/domain";

const getClientInput = z.object({ client_id: uuidField });
const getClientOutput = z.object({
  client: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      stage: z.string(),
      email: z.string().nullable(),
      phone: z.string().nullable(),
      requirements: z.string().nullable(),
      budgetMin: z.string().nullable(),
      budgetMax: z.string().nullable(),
      budgetCurrency: z.string(),
      preferredLocations: z.array(z.string()),
      propertyTypes: z.array(z.string()),
    })
    .nullable(),
});

const matchOutput = z.object({
  matches: z.array(matchSummarySchema),
  propertyMatchCards: z.array(propertyMatchCardSchema),
  clientId: z.string().uuid().optional(),
  clientName: z.string().optional(),
  propertyId: z.string().uuid().optional(),
});

function mapMatch(m: Awaited<ReturnType<typeof listMatchesForClient>>[number]) {
  return {
    id: m.id,
    score: m.score,
    hardPass: m.hardPass,
    property: m.property,
    client: { id: m.client.id, name: m.client.name, stage: m.client.stage },
  };
}

export function registerGetClientTool(): void {
  registerTool({
    name: "get_client",
    description: "Fetch one client record by id in the current organization.",
    inputSchema: getClientInput,
    outputSchema: getClientOutput,
    inputJsonSchema: {
      type: "object",
      properties: { client_id: { type: "string", format: "uuid" } },
      required: ["client_id"],
      additionalProperties: false,
    },
    permissions: ["client:read"],
    async execute(ctx: ToolExecutionContext, input: z.infer<typeof getClientInput>) {
      const row = await getClientById(ctx.org.organization.id, input.client_id);
      if (!row) return { client: null };
      return {
        client: {
          id: row.id,
          name: row.name,
          stage: STAGE_LABELS[row.stage as Stage] ?? row.stage,
          email: row.email,
          phone: row.phone,
          requirements: row.requirements,
          budgetMin: row.budgetMin,
          budgetMax: row.budgetMax,
          budgetCurrency: row.budgetCurrency,
          preferredLocations: row.preferredLocations ?? [],
          propertyTypes: row.propertyTypes ?? [],
        },
      };
    },
  });
}

export function registerFindClientMatchesTool(): void {
  registerTool({
    name: "find_client_matches",
    description: "List property matches for a client, ranked by score.",
    inputSchema: z.object({
      client_id: uuidField,
      limit: z.number().int().min(1).max(25).optional().default(10),
    }),
    outputSchema: matchOutput,
    inputJsonSchema: {
      type: "object",
      properties: {
        client_id: { type: "string", format: "uuid" },
        limit: { type: "integer", minimum: 1, maximum: 25 },
      },
      required: ["client_id"],
      additionalProperties: false,
    },
    permissions: ["client:read", "property:read"],
    permissionMode: "all",
    async execute(ctx, input) {
      const client = await getClientById(ctx.org.organization.id, input.client_id);
      if (!client) {
        return {
          matches: [],
          propertyMatchCards: [],
          clientId: input.client_id,
        };
      }
      const matches = await listMatchesForClient(
        ctx.org.organization.id,
        input.client_id,
        input.limit,
      );
      const cards = await buildPropertyMatchCards(ctx.org, matches, {
        clientId: client.id,
        clientName: client.name,
      });
      return {
        matches: matches.map(mapMatch),
        propertyMatchCards: cards,
        clientId: client.id,
        clientName: client.name,
      };
    },
  });
}

export function registerFindPropertyMatchesTool(): void {
  registerTool({
    name: "find_property_matches",
    description: "List client matches for a property listing, ranked by score.",
    inputSchema: z.object({
      property_id: uuidField,
      limit: z.number().int().min(1).max(25).optional().default(10),
    }),
    outputSchema: matchOutput,
    inputJsonSchema: {
      type: "object",
      properties: {
        property_id: { type: "string", format: "uuid" },
        limit: { type: "integer", minimum: 1, maximum: 25 },
      },
      required: ["property_id"],
      additionalProperties: false,
    },
    permissions: ["client:read", "property:read"],
    permissionMode: "all",
    async execute(ctx, input) {
      const matches = await listMatchesForProperty(
        ctx.org.organization.id,
        input.property_id,
        input.limit,
      );
      const cards = await buildPropertyMatchCards(ctx.org, matches);
      return {
        matches: matches.map(mapMatch),
        propertyMatchCards: cards,
        propertyId: input.property_id,
      };
    },
  });
}
