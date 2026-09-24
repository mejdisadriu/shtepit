import { z } from "zod";

import {
  LANGUAGES,
  PROPERTY_TYPES,
  SOURCES,
  STAGES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  URGENCIES,
  type Stage,
} from "@/lib/crm/domain";

const trimmed = (min: number, max: number) =>
  z.string().trim().min(min).max(max);

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v));

const uuid = z.string().uuid();

export const clientListQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  stages: z
    .string()
    .optional()
    .transform((v) =>
      v
        ? v
            .split(",")
            .filter((s): s is Stage => STAGES.includes(s as Stage))
        : [],
    ),
  assigned: z
    .enum(["any", "me", "unassigned"])
    .optional()
    .default("any"),
  assignedAgentId: z.string().min(1).optional(),
  source: z.enum(SOURCES).optional(),
  urgency: z.enum(URGENCIES).optional(),
  sort: z
    .enum(["updated_at", "created_at", "last_activity_at", "name", "stage"])
    .optional()
    .default("last_activity_at"),
  dir: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export type ClientListQuery = z.infer<typeof clientListQuerySchema>;

const budgetField = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return null;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? String(n) : null;
  });

const intField = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return null;
    const n = typeof v === "number" ? v : Number.parseInt(String(v), 10);
    return Number.isFinite(n) ? n : null;
  });

const stringList = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    if (!v) return [] as string[];
    const raw = Array.isArray(v) ? v : v.split(",").map((s) => s.trim());
    return raw.filter(Boolean);
  });

export const clientFormSchema = z
  .object({
    name: trimmed(1, 200),
    email: z
      .string()
      .trim()
      .email()
      .max(320)
      .optional()
      .or(z.literal(""))
      .transform((v) => (v === "" ? null : v)),
    phone: optionalTrimmed(40),
    preferredLanguage: z.enum(LANGUAGES).optional().or(z.literal("")).transform((v) => (v === "" ? null : v ?? null)),
    budgetMin: budgetField,
    budgetMax: budgetField,
    budgetCurrency: z.string().trim().max(8).optional().default("EUR"),
    preferredLocations: stringList,
    propertyTypes: z
      .array(z.enum(PROPERTY_TYPES))
      .optional()
      .default([]),
    bedroomsMin: intField,
    bedroomsMax: intField,
    requirements: optionalTrimmed(4000),
    desiredTransactionType: z
      .enum(["sale", "rent"])
      .optional()
      .or(z.literal(""))
      .transform((v) => (v === "" || v === undefined ? null : v)),
    urgency: z.enum(URGENCIES).optional().default("medium"),
    stage: z.enum(STAGES).optional().default("new"),
    source: z.enum(SOURCES).optional().or(z.literal("")).transform((v) => (v === "" ? null : v ?? null)),
    assignedAgentId: z
      .string()
      .min(1)
      .optional()
      .or(z.literal(""))
      .transform((v) => (v === "" ? null : v ?? null)),
    whatsappPhone: z
      .string()
      .trim()
      .regex(/^\+[1-9]\d{6,14}$/, "Use international format, e.g. +38344123456")
      .optional()
      .or(z.literal(""))
      .transform((v) => (v === "" ? null : v ?? null)),
    whatsappConsent: z.preprocess(
      (v) => v === true || v === "on" || v === "true" || v === "1",
      z.boolean().default(false),
    ),
  })
  .superRefine((data, ctx) => {
    const min = data.budgetMin === null ? null : Number(data.budgetMin);
    const max = data.budgetMax === null ? null : Number(data.budgetMax);
    if (min !== null && max !== null && max < min) {
      ctx.addIssue({
        code: "custom",
        message: "Maximum budget must be at least the minimum.",
        path: ["budgetMax"],
      });
    }
    if (
      data.bedroomsMin !== null &&
      data.bedroomsMax !== null &&
      data.bedroomsMax < data.bedroomsMin
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Maximum bedrooms must be at least the minimum.",
        path: ["bedroomsMax"],
      });
    }
    if (data.whatsappConsent && !data.whatsappPhone) {
      ctx.addIssue({
        code: "custom",
        message: "Add a WhatsApp number before enabling client alerts.",
        path: ["whatsappPhone"],
      });
    }
  });

export const stageChangeSchema = z.object({
  clientId: uuid,
  stage: z.enum(STAGES),
});

export const assignClientSchema = z.object({
  clientId: uuid,
  assignedAgentId: z
    .string()
    .min(1)
    .nullable()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v)),
});

export const bulkClientIdsSchema = z.object({
  clientIds: z.array(uuid).min(1).max(50),
});

export const bulkAssignSchema = bulkClientIdsSchema.extend({
  assignedAgentId: z
    .string()
    .min(1)
    .nullable()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v)),
});

export const bulkStageSchema = bulkClientIdsSchema.extend({
  stage: z.enum(STAGES),
});

export const noteBodySchema = z.object({
  clientId: uuid,
  body: trimmed(1, 8000),
});

export const noteUpdateSchema = z.object({
  noteId: uuid,
  body: trimmed(1, 8000),
  pinned: z.boolean().optional(),
});

export const taskFormSchema = z.object({
  clientId: uuid.optional(),
  title: trimmed(1, 200),
  description: optionalTrimmed(4000),
  priority: z.enum(TASK_PRIORITIES).optional().default("normal"),
  dueAt: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? new Date(v) : null)),
  assignedToId: z
    .string()
    .min(1)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v ?? null)),
});

export const taskStatusSchema = z.object({
  taskId: uuid,
  status: z.enum(TASK_STATUSES),
});

export const logActivitySchema = z.object({
  clientId: uuid,
  type: z.enum(["call", "email", "meeting", "viewing"]),
  summary: trimmed(1, 200),
  detail: optionalTrimmed(4000),
});

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
