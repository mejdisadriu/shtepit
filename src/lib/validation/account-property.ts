import { z } from "zod";

import { KOSOVO_CITIES } from "@/lib/geo/kosovo-cities";
import { AMENITIES, PROPERTY_TYPES, TRANSACTION_TYPES } from "@/lib/properties/domain";
import { toFieldErrors } from "@/lib/validation/properties";

const trimmed = (min: number, max: number) =>
  z.string().trim().min(min).max(max);

const optionalTrimmed = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) => {
      const s = typeof v === "string" ? v.trim() : "";
      return s === "" ? null : s.slice(0, max);
    });

const numericField = z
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

/** Optional contact — never blocks publish on bad format. */
const looseOptionalEmail = z
  .string()
  .optional()
  .transform((v) => {
    const raw = typeof v === "string" ? v.trim() : "";
    if (!raw) return null;
    const check = z.string().email().safeParse(raw);
    if (!check.success) return null;
    return raw.trim().toLowerCase();
  });

const looseOptionalPhone = z
  .string()
  .optional()
  .transform((v) => {
    const raw = typeof v === "string" ? v.trim() : "";
    return raw === "" ? null : raw.slice(0, 32);
  });

/** Private seller /account: only title, listing type, property type, city required. */
export const accountPropertyFormSchema = z.object({
  title: trimmed(1, 240),
  transactionType: z.enum(TRANSACTION_TYPES, {
    message: "Zgjidh llojin e listimit",
  }),
  propertyType: z.enum(PROPERTY_TYPES, {
    message: "Zgjidh llojin e pronës",
  }),
  city: z.enum(KOSOVO_CITIES, { message: "Zgjidh qytetin" }),
  price: numericField,
  currency: z.string().trim().max(8).optional().default("EUR"),
  neighborhood: optionalTrimmed(120),
  bedrooms: intField,
  bathrooms: numericField,
  sizeSqm: numericField,
  floor: intField,
  yearBuilt: intField,
  addressLine1: optionalTrimmed(240),
  furnished: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on"), z.literal("")])
    .optional()
    .transform((v) => v === true || v === "true" || v === "on"),
  amenities: z
    .array(z.enum(AMENITIES))
    .optional()
    .default([]),
  description: optionalTrimmed(12000),
  contactEmail: looseOptionalEmail,
  contactPhone: looseOptionalPhone,
  website: z
    .string()
    .optional()
    .transform((v) => (typeof v === "string" ? v.trim() : "")),
});

export type AccountPropertyFormInput = z.infer<typeof accountPropertyFormSchema>;

export type AccountPropertyFormValues = {
  title: string;
  transactionType: string;
  propertyType: string;
  city: string;
  price: string;
  currency: string;
  neighborhood: string;
  addressLine1: string;
  bedrooms: string;
  bathrooms: string;
  sizeSqm: string;
  floor: string;
  yearBuilt: string;
  furnished: boolean;
  amenities: string[];
  description: string;
  contactEmail: string;
  contactPhone: string;
};

export function accountFormFieldsFromFormData(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const amenities: string[] = [];
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) continue;
    if (key === "propertyId") continue;
    if (key === "amenities" || key === "amenities[]") {
      if (typeof value === "string" && value) amenities.push(value);
      continue;
    }
    out[key] = value;
  }
  if (amenities.length > 0) out.amenities = amenities;
  const intent = formData.get("wizardIntent");
  if (intent === "draft" || intent === "publish") out.wizardIntent = intent;
  if (formData.get("propertyId")) out.propertyId = String(formData.get("propertyId"));
  return out;
}

export function accountFormValuesFromFormData(formData: FormData): AccountPropertyFormValues {
  const raw = accountFormFieldsFromFormData(formData);
  const str = (key: string) => {
    const v = raw[key];
    return typeof v === "string" ? v : "";
  };
  return {
    title: str("title"),
    transactionType: str("transactionType") || "sale",
    propertyType: str("propertyType"),
    city: str("city"),
    price: str("price"),
    currency: str("currency") || "EUR",
    neighborhood: str("neighborhood"),
    addressLine1: str("addressLine1"),
    bedrooms: str("bedrooms"),
    bathrooms: str("bathrooms"),
    sizeSqm: str("sizeSqm"),
    floor: str("floor"),
    yearBuilt: str("yearBuilt"),
    furnished: raw.furnished === true || raw.furnished === "true" || raw.furnished === "on",
    amenities: Array.isArray(raw.amenities)
      ? raw.amenities.map(String)
      : [],
    description: str("description"),
    contactEmail: str("contactEmail"),
    contactPhone: str("contactPhone"),
  };
}

export function toAccountPropertyFieldErrors(error: z.ZodError): Record<string, string> {
  return toFieldErrors(error);
}

export function firstFieldErrorMessage(errors: Record<string, string>): string | undefined {
  return Object.values(errors)[0];
}
