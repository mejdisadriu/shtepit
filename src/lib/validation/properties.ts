import { z } from "zod";

import {
  AMENITIES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  TRANSACTION_TYPES,
  type PropertyStatus,
} from "@/lib/properties/domain";
import { KOSOVO_CITIES } from "@/lib/geo/kosovo-cities";

const trimmed = (min: number, max: number) =>
  z.string().trim().min(min).max(max);

const optionalTrimmed = (max: number) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => {
      if (v === undefined || v === null) return null;
      const s = v.trim();
      return s === "" ? null : s.slice(0, max);
    });

const numericField = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return null;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? String(n) : null;
  });

const intField = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return null;
    const n = typeof v === "number" ? v : Number.parseInt(String(v), 10);
    return Number.isFinite(n) ? n : null;
  });

export const propertyListQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  status: z.enum(PROPERTY_STATUSES).optional(),
  transactionType: z.enum(TRANSACTION_TYPES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  city: z.enum(KOSOVO_CITIES).optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  sort: z
    .enum(["updated_at", "created_at", "price", "title"])
    .optional()
    .default("updated_at"),
  dir: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export type PropertyListQuery = z.infer<typeof propertyListQuerySchema>;

export const propertyFormSchema = z.object({
  title: trimmed(1, 240),
  status: z.enum(PROPERTY_STATUSES).optional().default("draft"),
  transactionType: z.enum(TRANSACTION_TYPES).optional().default("sale"),
  price: numericField,
  currency: z.string().trim().max(8).optional().default("EUR"),
  addressLine1: optionalTrimmed(240),
  addressLine2: optionalTrimmed(240),
  city: z.enum(KOSOVO_CITIES, { message: "Choose a city in Kosovo" }),
  neighborhood: optionalTrimmed(120),
  country: optionalTrimmed(80).transform((v) => v ?? ""),
  latitude: numericField,
  longitude: numericField,
  propertyType: z.enum(PROPERTY_TYPES).optional().or(z.literal("")).transform((v) => (v === "" ? null : v ?? null)),
  bedrooms: intField,
  bathrooms: numericField,
  sizeSqm: numericField,
  floor: intField,
  yearBuilt: intField,
  parking: optionalTrimmed(120),
  furnished: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")])
    .optional()
    .transform((v) => v === true || v === "true" || v === "on"),
  amenities: z
    .array(z.enum(AMENITIES))
    .optional()
    .default([]),
  description: optionalTrimmed(12000),
  listingAgentId: z
    .union([z.string().min(1), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  internalRef: optionalTrimmed(80),
  marketplaceWhatsappPhone: z
    .union([
      z
        .string()
        .trim()
        .regex(/^\+[1-9]\d{6,14}$/, "Use international format, e.g. +38344123456"),
      z.literal(""),
      z.null(),
    ])
    .optional()
    .transform((v) => (v === "" || v === undefined || v === null ? null : v)),
  marketplaceVisible: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")])
    .optional()
    .transform((v) => {
      if (v === undefined) return true;
      if (v === false || v === "false") return false;
      return v === true || v === "true" || v === "on";
    }),
});

export const propertyIdSchema = z.object({
  propertyId: z.string().uuid(),
});

export const propertyMarketplaceWhatsappSchema = z.object({
  propertyId: z.string().uuid(),
  marketplaceWhatsappPhone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{6,14}$/, "Use international format, e.g. +38344123456")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v ?? null)),
});

export const archivePropertySchema = propertyIdSchema.extend({
  archive: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function parseStatus(value: unknown): PropertyStatus {
  return typeof value === "string" &&
    (PROPERTY_STATUSES as readonly string[]).includes(value)
    ? (value as PropertyStatus)
    : "draft";
}
