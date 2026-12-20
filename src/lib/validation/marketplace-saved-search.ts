import { z } from "zod";

import { PROPERTY_TYPES } from "@/lib/crm/domain";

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

export const savedSearchFormSchema = z
  .object({
    email: z.string().trim().email().max(320),
    desiredTransactionType: z
      .enum(["sale", "rent"])
      .optional()
      .or(z.literal(""))
      .transform((v) => (v === "" || v === undefined ? null : v)),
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
    requirements: z
      .string()
      .trim()
      .max(4000)
      .optional()
      .or(z.literal(""))
      .transform((v) => (v === "" ? null : v ?? null)),
    website: z.string().max(0).optional().or(z.literal("")),
    drawArea: z.string().trim().max(8000).optional().or(z.literal("")),
    centerLat: z.coerce.number().optional(),
    centerLng: z.coerce.number().optional(),
    radiusKm: z.coerce.number().optional(),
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
  });

export type SavedSearchFormInput = z.infer<typeof savedSearchFormSchema>;

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
