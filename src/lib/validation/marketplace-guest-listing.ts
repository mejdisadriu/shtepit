import { z } from "zod";

import { PROPERTY_TYPES } from "@/lib/crm/domain";
import { AMENITIES, TRANSACTION_TYPES } from "@/lib/properties/domain";

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v));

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

const phoneE164 = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{6,14}$/, "Use international format, e.g. +38344123456")
  .optional()
  .or(z.literal(""))
  .transform((v) => (v === "" || v === undefined ? null : v));

export const guestPropertyListingFormSchema = z.object({
  contactName: trimmed(1, 120),
  contactEmail: z.string().trim().email().max(320),
  contactPhone: optionalTrimmed(40),
  whatsappPhone: phoneE164,
  title: trimmed(1, 240),
  transactionType: z.enum(TRANSACTION_TYPES).optional().default("sale"),
  price: numericField,
  currency: z.string().trim().max(8).optional().default("EUR"),
  addressLine1: optionalTrimmed(240),
  city: trimmed(1, 120),
  neighborhood: optionalTrimmed(120),
  country: optionalTrimmed(80).transform((v) => v ?? "Kosovo"),
  propertyType: z
    .enum(PROPERTY_TYPES)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" || v === undefined ? null : v)),
  bedrooms: intField,
  bathrooms: numericField,
  sizeSqm: numericField,
  floor: intField,
  furnished: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")])
    .optional()
    .transform((v) => v === true || v === "true" || v === "on"),
  amenities: z.array(z.enum(AMENITIES)).optional().default([]),
  description: optionalTrimmed(12000),
  /** Honeypot — must stay empty. */
  website: z.string().optional().default(""),
});

export type GuestPropertyListingFormInput = z.infer<typeof guestPropertyListingFormSchema>;

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
