import { z } from "zod";

import { PROPERTY_TYPES } from "@/lib/crm/domain";
import { AMENITIES, TRANSACTION_TYPES } from "@/lib/properties/domain";
import { KOSOVO_CITIES, resolveKosovoCity } from "@/lib/geo/kosovo-cities";

function parseAmenitiesParam(val: unknown): (typeof AMENITIES)[number][] | undefined {
  if (val === undefined || val === null || val === "") return undefined;
  const raw = Array.isArray(val) ? val : String(val).split(",");
  const out = raw
    .map((s) => String(s).trim())
    .filter((s): s is (typeof AMENITIES)[number] =>
      (AMENITIES as readonly string[]).includes(s),
    );
  return out.length > 0 ? out : undefined;
}

function parseFurnishedParam(val: unknown): boolean | undefined {
  if (val === undefined || val === null || val === "" || val === "any") return undefined;
  if (val === true || val === "true" || val === "1" || val === "on") return true;
  if (val === false || val === "false" || val === "0" || val === "off") return false;
  return undefined;
}

export const marketplaceListQuerySchema = z.object({
  q: z.string().trim().max(200).optional().default(""),
  transactionType: z.enum(TRANSACTION_TYPES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  city: z.preprocess(
    (val) => {
      if (val === undefined || val === null || val === "") return undefined;
      return resolveKosovoCity(String(val).trim());
    },
    z.enum(KOSOVO_CITIES).optional(),
  ),
  neighborhood: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  bedroomsMin: z.coerce.number().int().min(0).optional(),
  bathroomsMin: z.coerce.number().optional(),
  minSizeSqm: z.coerce.number().min(0).optional(),
  maxSizeSqm: z.coerce.number().min(0).optional(),
  furnished: z.preprocess(parseFurnishedParam, z.boolean().optional()),
  amenities: z.preprocess(parseAmenitiesParam, z.array(z.enum(AMENITIES)).optional()),
  agencySlug: z.string().trim().max(80).optional(),
  sort: z.enum(["relevance", "price", "newest", "pricePerSqm"]).optional().default("relevance"),
  dir: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(48).optional().default(12),
  view: z.enum(["grid", "list", "map"]).optional().default("grid"),
  centerLat: z.coerce.number().min(-90).max(90).optional(),
  centerLng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(0.05).max(500).optional(),
  /** Closed freehand polygon: `lat,lng;lat,lng;…` */
  drawArea: z.string().trim().max(8000).optional(),
  listingVisibility: z.enum(["public", "exclusive", "limited"]).optional(),
  luxury: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("1"), z.literal("0")])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      return v === true || v === "true" || v === "1";
    }),
}).refine(
  (data) => {
    const hasCenter = data.centerLat !== undefined || data.centerLng !== undefined;
    const hasRadius = data.radiusKm !== undefined;
    if (!hasCenter && !hasRadius) return true;
    return (
      data.centerLat !== undefined &&
      data.centerLng !== undefined &&
      data.radiusKm !== undefined
    );
  },
  { message: "Map radius search requires centerLat, centerLng, and radiusKm together." },
).refine(
  (data) => {
    const hasDraw = Boolean(data.drawArea?.trim());
    const hasRadius =
      data.centerLat !== undefined ||
      data.centerLng !== undefined ||
      data.radiusKm !== undefined;
    return !(hasDraw && hasRadius);
  },
  { message: "Use either drawArea or center/radius geo search, not both." },
).refine(
  (data) => {
    if (data.minSizeSqm === undefined || data.maxSizeSqm === undefined) return true;
    return data.minSizeSqm <= data.maxSizeSqm;
  },
  { message: "Minimum size cannot exceed maximum size." },
);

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
  if (q.minSizeSqm !== undefined) params.set("minSizeSqm", String(q.minSizeSqm));
  if (q.maxSizeSqm !== undefined) params.set("maxSizeSqm", String(q.maxSizeSqm));
  if (q.furnished === true) params.set("furnished", "true");
  if (q.furnished === false) params.set("furnished", "false");
  if (q.amenities?.length) params.set("amenities", q.amenities.join(","));
  if (q.agencySlug) params.set("agencySlug", q.agencySlug);
  if (q.sort !== "relevance") params.set("sort", q.sort);
  if (q.dir !== "desc") params.set("dir", q.dir);
  if (q.page !== 1) params.set("page", String(q.page));
  if (q.view !== "grid") params.set("view", q.view);
  if (q.centerLat !== undefined) params.set("centerLat", String(q.centerLat));
  if (q.centerLng !== undefined) params.set("centerLng", String(q.centerLng));
  if (q.radiusKm !== undefined) params.set("radiusKm", String(q.radiusKm));
  if (q.drawArea?.trim()) params.set("drawArea", q.drawArea.trim());
  if (q.listingVisibility) params.set("listingVisibility", q.listingVisibility);
  if (q.luxury) params.set("luxury", "1");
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
