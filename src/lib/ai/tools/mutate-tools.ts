import "server-only";

import { z } from "zod";

import { updateClient } from "@/lib/crm/mutations/clients";
import { createTask } from "@/lib/crm/mutations/tasks";
import { getClientById } from "@/lib/crm/queries/clients";
import { STAGES, TASK_PRIORITIES } from "@/lib/crm/domain";
import { updateProperty } from "@/lib/properties/mutations/properties";
import { getPropertyById } from "@/lib/properties/queries/properties";
import { PROPERTY_STATUSES } from "@/lib/properties/domain";
import { registerTool } from "@/lib/ai/tools/registry";
import { pendingConfirmationSchema, uuidField } from "@/lib/ai/tools/schemas";
import type { ToolExecutionContext } from "@/lib/ai/tools/types";
import { clientFormSchema } from "@/lib/validation/crm";
import { propertyFormSchema } from "@/lib/validation/properties";

const mutationOutput = z.union([
  pendingConfirmationSchema,
  z.object({
    status: z.literal("completed"),
    message: z.string(),
    id: z.string().uuid().optional(),
  }),
]);

async function clientFormFromId(ctx: ToolExecutionContext, clientId: string) {
  const row = await getClientById(ctx.org.organization.id, clientId);
  if (!row) return null;
  return clientFormSchema.parse({
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    preferredLanguage: row.preferredLanguage ?? "",
    budgetMin: row.budgetMin ?? "",
    budgetMax: row.budgetMax ?? "",
    budgetCurrency: row.budgetCurrency,
    preferredLocations: row.preferredLocations?.join(", ") ?? "",
    propertyTypes: row.propertyTypes ?? [],
    bedroomsMin: row.bedroomsMin ?? "",
    bedroomsMax: row.bedroomsMax ?? "",
    requirements: row.requirements ?? "",
    desiredTransactionType: row.desiredTransactionType ?? "",
    urgency: row.urgency,
    stage: row.stage,
    source: row.source ?? "",
    assignedAgentId: row.assignedAgentId ?? "",
  });
}

async function propertyFormFromId(ctx: ToolExecutionContext, propertyId: string) {
  const row = await getPropertyById(ctx.org.organization.id, propertyId);
  if (!row) return null;
  return propertyFormSchema.parse({
    title: row.title,
    status: row.status,
    transactionType: row.transactionType,
    price: row.price ?? "",
    currency: row.currency,
    addressLine1: row.addressLine1 ?? "",
    addressLine2: row.addressLine2 ?? "",
    city: row.city ?? "",
    neighborhood: row.neighborhood ?? "",
    country: row.country ?? "",
    latitude: row.latitude ?? "",
    longitude: row.longitude ?? "",
    propertyType: row.propertyType ?? "",
    bedrooms: row.bedrooms ?? "",
    bathrooms: row.bathrooms ?? "",
    sizeSqm: row.sizeSqm ?? "",
    floor: row.floor ?? "",
    yearBuilt: row.yearBuilt ?? "",
    parking: row.parking ?? "",
    furnished: row.furnished ? "true" : "false",
    amenities: row.amenities ?? [],
    description: row.description ?? "",
    listingAgentId: row.listingAgentId ?? "",
    internalRef: row.internalRef ?? "",
    marketplaceVisible: row.marketplaceVisible ? "true" : "false",
  });
}

const updateClientInput = z.object({
  client_id: uuidField,
  name: z.string().trim().min(1).max(200).optional(),
  email: z.string().email().max(320).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional(),
  requirements: z.string().trim().max(4000).optional(),
  stage: z.enum(STAGES).optional(),
});

const updatePropertyInput = z.object({
  property_id: uuidField,
  title: z.string().trim().min(1).max(240).optional(),
  status: z.enum(PROPERTY_STATUSES).optional(),
  price: z.union([z.string(), z.number()]).optional(),
  description: z.string().trim().max(8000).optional(),
  marketplace_visible: z.boolean().optional(),
});

const createTaskInput = z.object({
  title: z.string().trim().min(1).max(200),
  client_id: uuidField.optional(),
  description: z.string().trim().max(2000).optional(),
  priority: z.enum(TASK_PRIORITIES).optional().default("normal"),
  due_at: z.string().datetime().optional(),
});

const createFollowupInput = z.object({
  client_id: uuidField,
  due_at: z.string().datetime(),
  notes: z.string().trim().max(2000).optional(),
});

export function registerMutatingTools(): void {
  registerTool({
    name: "update_client",
    description: "Update client fields (requires user confirmation before applying).",
    inputSchema: updateClientInput,
    outputSchema: mutationOutput,
    requiresConfirmation: true,
    inputJsonSchema: {
      type: "object",
      properties: {
        client_id: { type: "string", format: "uuid" },
        name: { type: "string" },
        email: { type: "string" },
        phone: { type: "string" },
        requirements: { type: "string" },
        stage: { type: "string" },
      },
      required: ["client_id"],
      additionalProperties: false,
    },
    permissions: ["client:update", "client:update_own"],
    permissionMode: "any",
    async preparePreview(ctx, input) {
      const existing = await getClientById(ctx.org.organization.id, input.client_id);
      if (!existing) return "Client not found.";
      const changes: string[] = [];
      if (input.name && input.name !== existing.name) changes.push(`Name → ${input.name}`);
      if (input.stage && input.stage !== existing.stage) changes.push(`Stage → ${input.stage}`);
      if (input.requirements) changes.push("Requirements will be updated.");
      return changes.length > 0
        ? `Update client ${existing.name}:\n${changes.join("\n")}`
        : `Update client ${existing.name} (review fields).`;
    },
    async execute(ctx, input) {
      if (!ctx.confirmedPending) {
        throw new Error("update_client requires confirmation");
      }
      const base = await clientFormFromId(ctx, input.client_id);
      if (!base) throw new Error("Client not found.");
      const merged = clientFormSchema.parse({
        ...base,
        ...(input.name ? { name: input.name } : {}),
        ...(input.email !== undefined ? { email: input.email } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.requirements !== undefined ? { requirements: input.requirements } : {}),
        ...(input.stage ? { stage: input.stage } : {}),
      });
      await updateClient(ctx.org, input.client_id, merged);
      return { status: "completed" as const, message: "Client updated.", id: input.client_id };
    },
  });

  registerTool({
    name: "update_property",
    description: "Update listing fields (requires user confirmation before applying).",
    inputSchema: updatePropertyInput,
    outputSchema: mutationOutput,
    requiresConfirmation: true,
    inputJsonSchema: {
      type: "object",
      properties: {
        property_id: { type: "string", format: "uuid" },
        title: { type: "string" },
        status: { type: "string" },
        price: {},
        description: { type: "string" },
        marketplace_visible: { type: "boolean" },
      },
      required: ["property_id"],
      additionalProperties: false,
    },
    permissions: ["property:update", "property:update_own"],
    permissionMode: "any",
    async preparePreview(ctx, input) {
      const row = await getPropertyById(ctx.org.organization.id, input.property_id);
      if (!row) return "Property not found.";
      const changes: string[] = [];
      if (input.title) changes.push(`Title → ${input.title}`);
      if (input.status) changes.push(`Status → ${input.status}`);
      if (input.price !== undefined) changes.push(`Price → ${input.price}`);
      return `Update listing ${row.title}:\n${changes.join("\n") || "Review proposed changes."}`;
    },
    async execute(ctx, input) {
      if (!ctx.confirmedPending) {
        throw new Error("update_property requires confirmation");
      }
      const base = await propertyFormFromId(ctx, input.property_id);
      if (!base) throw new Error("Property not found.");
      const merged = propertyFormSchema.parse({
        ...base,
        ...(input.title ? { title: input.title } : {}),
        ...(input.status ? { status: input.status } : {}),
        ...(input.price !== undefined ? { price: String(input.price) } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.marketplace_visible !== undefined
          ? { marketplaceVisible: input.marketplace_visible ? "true" : "false" }
          : {}),
      });
      await updateProperty(ctx.org, input.property_id, merged);
      return {
        status: "completed" as const,
        message: "Property updated.",
        id: input.property_id,
      };
    },
  });

  registerTool({
    name: "create_task",
    description: "Create a CRM task (requires user confirmation before applying).",
    inputSchema: createTaskInput,
    outputSchema: mutationOutput,
    requiresConfirmation: true,
    inputJsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        client_id: { type: "string", format: "uuid" },
        description: { type: "string" },
        priority: { type: "string" },
        due_at: { type: "string", format: "date-time" },
      },
      required: ["title"],
      additionalProperties: false,
    },
    permissions: ["client:update", "client:update_own"],
    permissionMode: "any",
    async preparePreview(_ctx, input) {
      return `Create task: ${input.title}${input.client_id ? ` (linked to client)` : ""}`;
    },
    async execute(ctx, input) {
      if (!ctx.confirmedPending) throw new Error("create_task requires confirmation");
      const { id } = await createTask(ctx.org, {
        title: input.title,
        clientId: input.client_id ?? null,
        description: input.description ?? null,
        priority: input.priority,
        dueAt: input.due_at ? new Date(input.due_at) : null,
      });
      return { status: "completed" as const, message: "Task created.", id };
    },
  });

  registerTool({
    name: "create_followup",
    description: "Schedule a follow-up task for a client (requires confirmation).",
    inputSchema: createFollowupInput,
    outputSchema: mutationOutput,
    requiresConfirmation: true,
    inputJsonSchema: {
      type: "object",
      properties: {
        client_id: { type: "string", format: "uuid" },
        due_at: { type: "string", format: "date-time" },
        notes: { type: "string" },
      },
      required: ["client_id", "due_at"],
      additionalProperties: false,
    },
    permissions: ["client:update", "client:update_own"],
    permissionMode: "any",
    async preparePreview(ctx, input) {
      const client = await getClientById(ctx.org.organization.id, input.client_id);
      return `Schedule follow-up for ${client?.name ?? "client"} on ${input.due_at}`;
    },
    async execute(ctx, input) {
      if (!ctx.confirmedPending) throw new Error("create_followup requires confirmation");
      const client = await getClientById(ctx.org.organization.id, input.client_id);
      if (!client) throw new Error("Client not found.");
      const title = `Follow up: ${client.name}`;
      const { id } = await createTask(ctx.org, {
        clientId: input.client_id,
        title,
        description: input.notes ?? null,
        priority: "normal",
        dueAt: new Date(input.due_at),
      });
      return { status: "completed" as const, message: "Follow-up task scheduled.", id };
    },
  });
}
