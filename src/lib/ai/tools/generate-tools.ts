import "server-only";

import { count, eq } from "drizzle-orm";
import { z } from "zod";

import { clients, properties, tasks } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { getClientById } from "@/lib/crm/queries/clients";
import { listActivitiesForClient } from "@/lib/crm/queries/timeline";
import { getPropertyById } from "@/lib/properties/queries/properties";
import { formatPropertyPrice } from "@/lib/properties/domain";
import { countMatches } from "@/lib/matching/queries";
import { getDealStatsForCurrentMonth } from "@/lib/deals/queries/deals";
import { registerTool } from "@/lib/ai/tools/registry";
import { uuidField } from "@/lib/ai/tools/schemas";
import { STAGE_LABELS, type Stage } from "@/lib/crm/domain";

const textOutput = z.object({
  draft: z.string(),
  kind: z.enum(["summary", "listing", "message", "business"]),
  groundedOn: z.array(z.string()),
});

export function registerGenerateTools(): void {
  registerTool({
    name: "summarize_client",
    description: "Summarize a client from confirmed CRM data only.",
    inputSchema: z.object({ client_id: uuidField }),
    outputSchema: textOutput,
    inputJsonSchema: {
      type: "object",
      properties: { client_id: { type: "string", format: "uuid" } },
      required: ["client_id"],
      additionalProperties: false,
    },
    permissions: ["client:read"],
    async execute(ctx, input) {
      const client = await getClientById(ctx.org.organization.id, input.client_id);
      if (!client) {
        return { draft: "Client not found.", kind: "summary" as const, groundedOn: [] };
      }
      const activities = await listActivitiesForClient(ctx.org.organization.id, input.client_id, 5);
      const lines = [
        `${client.name} (${STAGE_LABELS[client.stage as Stage] ?? client.stage})`,
        client.email ? `Email: ${client.email}` : null,
        client.requirements ? `Requirements: ${client.requirements}` : null,
        activities.length
          ? `Recent activity: ${activities.map((a) => a.summary).join("; ")}`
          : "Recent activity: none recorded",
      ].filter(Boolean);
      return {
        draft: lines.join("\n"),
        kind: "summary" as const,
        groundedOn: ["get_client", "activities"],
      };
    },
  });

  registerTool({
    name: "summarize_property",
    description: "Summarize a property listing from confirmed data only.",
    inputSchema: z.object({ property_id: uuidField }),
    outputSchema: textOutput,
    inputJsonSchema: {
      type: "object",
      properties: { property_id: { type: "string", format: "uuid" } },
      required: ["property_id"],
      additionalProperties: false,
    },
    permissions: ["property:read"],
    async execute(ctx, input) {
      const row = await getPropertyById(ctx.org.organization.id, input.property_id);
      if (!row) {
        return { draft: "Property not found.", kind: "summary" as const, groundedOn: [] };
      }
      const price = formatPropertyPrice(row.price, row.currency) ?? "Price on request";
      const draft = [
        row.title,
        `${row.status} · ${row.transactionType} · ${price}`,
        [row.neighborhood, row.city].filter(Boolean).join(", ") || "Location not set",
        row.description ? row.description.slice(0, 400) : null,
      ]
        .filter(Boolean)
        .join("\n");
      return { draft, kind: "summary" as const, groundedOn: ["get_property"] };
    },
  });

  registerTool({
    name: "generate_listing",
    description: "Draft marketing copy for a listing (review before publishing).",
    inputSchema: z.object({ property_id: uuidField, tone: z.enum(["professional", "friendly"]).optional() }),
    outputSchema: textOutput,
    inputJsonSchema: {
      type: "object",
      properties: {
        property_id: { type: "string", format: "uuid" },
        tone: { type: "string", enum: ["professional", "friendly"] },
      },
      required: ["property_id"],
      additionalProperties: false,
    },
    permissions: ["property:read"],
    async execute(ctx, input) {
      const row = await getPropertyById(ctx.org.organization.id, input.property_id);
      if (!row) {
        return { draft: "Property not found.", kind: "listing" as const, groundedOn: [] };
      }
      const price = formatPropertyPrice(row.price, row.currency) ?? "Price on request";
      const tone = input.tone ?? "professional";
      const draft = [
        `${row.title} — ${price}`,
        `${tone === "friendly" ? "You'll love" : "Presenting"} this ${row.propertyType ?? "property"} for ${row.transactionType}.`,
        row.description ?? "Contact us for details and viewings.",
      ].join("\n\n");
      return { draft, kind: "listing" as const, groundedOn: ["property record"] };
    },
  });

  registerTool({
    name: "generate_message",
    description: "Draft a client message from CRM context (does not send email).",
    inputSchema: z.object({
      client_id: uuidField,
      purpose: z.string().trim().min(1).max(200),
    }),
    outputSchema: textOutput,
    inputJsonSchema: {
      type: "object",
      properties: {
        client_id: { type: "string", format: "uuid" },
        purpose: { type: "string" },
      },
      required: ["client_id", "purpose"],
      additionalProperties: false,
    },
    permissions: ["client:read"],
    async execute(ctx, input) {
      const client = await getClientById(ctx.org.organization.id, input.client_id);
      if (!client) {
        return { draft: "Client not found.", kind: "message" as const, groundedOn: [] };
      }
      const draft = `Hi ${client.name.split(" ")[0] ?? client.name},\n\n${input.purpose}\n\nBest regards,\n${ctx.org.organization.name}`;
      return { draft, kind: "message" as const, groundedOn: ["client record"] };
    },
  });

  registerTool({
    name: "generate_business_summary",
    description: "Summarize workspace counts for the current organization.",
    inputSchema: z.object({}).strict(),
    outputSchema: textOutput,
    inputJsonSchema: { type: "object", properties: {}, additionalProperties: false },
    permissions: ["organization:read"],
    async execute(ctx) {
      const orgId = ctx.org.organization.id;
      const [clientCount, propertyCount, openTasks, matchCount, dealStats] = await Promise.all([
        withOrgContext(orgId, async (tx) => {
          const [row] = await tx.select({ value: count() }).from(clients);
          return row?.value ?? 0;
        }),
        withOrgContext(orgId, async (tx) => {
          const [row] = await tx.select({ value: count() }).from(properties);
          return row?.value ?? 0;
        }),
        withOrgContext(orgId, async (tx) => {
          const [row] = await tx
            .select({ value: count() })
            .from(tasks)
            .where(eq(tasks.status, "open"));
          return row?.value ?? 0;
        }),
        countMatches(orgId),
        getDealStatsForCurrentMonth(orgId),
      ]);
      const draft = [
        `${ctx.org.organization.name} workspace snapshot`,
        `Clients: ${clientCount}`,
        `Listings: ${propertyCount}`,
        `Open tasks: ${openTasks}`,
        `Stored matches: ${matchCount}`,
        `Deals closed this month: ${dealStats.closedCount}`,
        `Commission this month (raw sum): ${dealStats.currencyNote} ${dealStats.commissionTotal}`,
      ].join("\n");
      return {
        draft,
        kind: "business" as const,
        groundedOn: ["clients", "properties", "tasks", "matches", "deals"],
      };
    },
  });
}
