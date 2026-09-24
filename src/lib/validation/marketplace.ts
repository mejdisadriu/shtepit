import { z } from "zod";

import { PROPERTY_TYPES } from "@/lib/crm/domain";
import { TRANSACTION_TYPES } from "@/lib/properties/domain";

export const marketplaceListQuerySchema = z.object({
  q: z.string().trim().max(200).optional().default(""),
  transactionType: z.enum(TRANSACTION_TYPES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  city: z.string().trim().max(80).optional(),
  neighborhood: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  bedroomsMin: z.coerce.number().int().min(0).optional(),
  bathroomsMin: z.coerce.number().optional(),
  sort: z.enum(["relevance", "price", "newest"]).optional().default("relevance"),
  dir: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(48).optional().default(12),
  view: z.enum(["grid", "list"]).optional().default("grid"),
});

export const MARKETPLACE_RESULTS_VIEW_STORAGE_KEY = "nexa-marketplace-results-view";

export type MarketplaceListQuery = z.infer<typeof marketplaceListQuerySchema>;

export function marketplaceQueryString(
  query: MarketplaceListQuery,
  overrides?: Partial<MarketplaceListQuery>,
): string {
  const q = { ...query, ...overrides };
  const params = new URLSearchParams();
  if (q.q) params.set("q", q.q);
  if (q.transactionType) params.set("transactionType", q.transactionType);
  if (q.propertyType) params.set("propertyType", q.propertyType);
  if (q.city) params.set("city", q.city);
  if (q.neighborhood) params.set("neighborhood", q.neighborhood);
  if (q.minPrice !== undefined) params.set("minPrice", String(q.minPrice));
  if (q.maxPrice !== undefined) params.set("maxPrice", String(q.maxPrice));
  if (q.bedroomsMin !== undefined) params.set("bedroomsMin", String(q.bedroomsMin));
  if (q.bathroomsMin !== undefined) params.set("bathroomsMin", String(q.bathroomsMin));
  if (q.sort !== "relevance") params.set("sort", q.sort);
  if (q.dir !== "desc") params.set("dir", q.dir);
  if (q.page !== 1) params.set("page", String(q.page));
  if (q.view !== "grid") params.set("view", q.view);
  const s = params.toString();
  return s ? `?${s}` : "";
}

export const marketplaceInquirySchema = z.object({
  propertyId: z.string().uuid(),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v)),
  message: z
    .string()
    .trim()
    .max(4000)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v)),
  website: z.string().max(0).optional().or(z.literal("")),
});

export type MarketplaceInquiryInput = z.infer<typeof marketplaceInquirySchema>;

export const marketplaceSettingsSchema = z.object({
  enabled: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")])
    .optional()
    .transform((v) => v === true || v === "true" || v === "on"),
  publicContactEmail: z
    .string()
    .trim()
    .email()
    .max(320)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v ?? null)),
  publicContactPhone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v ?? null)),
  showAgencyName: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")])
    .optional()
    .transform((v) => v === undefined || v === true || v === "true" || v === "on"),
  showLogo: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")])
    .optional()
    .transform((v) => v === undefined || v === true || v === "true" || v === "on"),
});

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
