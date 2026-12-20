import { z } from "zod";

import { normalizeAuthEmail } from "@/lib/auth/email-registration";
import { KOSOVO_CITIES } from "@/lib/geo/kosovo-cities";
import {
  PROPERTY_TYPES,
  TRANSACTION_TYPES,
} from "@/lib/properties/domain";
import { toFieldErrors as propertyFieldErrors } from "@/lib/validation/properties";

const trimmed = (min: number, max: number) =>
  z.string().trim().min(min).max(max);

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

const optionalEmail = z
  .union([z.literal(""), z.string().trim().email("Enter a valid email")])
  .optional()
  .transform((v) => {
    if (v === undefined || v === "") return null;
    return normalizeAuthEmail(v);
  });

const optionalPhone = z
  .string()
  .trim()
  .max(32)
  .optional()
  .or(z.literal(""))
  .transform((v) => (v === "" ? null : v ?? null));

export const guestPropertyFormSchema = z.object({
  title: trimmed(1, 240),
  transactionType: z.enum(TRANSACTION_TYPES).optional().default("sale"),
  price: numericField,
  currency: z.string().trim().max(8).optional().default("EUR"),
  city: z.enum(KOSOVO_CITIES, { message: "Choose a city in Kosovo" }),
  neighborhood: optionalTrimmed(120),
  propertyType: z
    .enum(PROPERTY_TYPES)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v ?? null)),
  bedrooms: intField,
  bathrooms: numericField,
  sizeSqm: numericField,
  description: optionalTrimmed(12000),
  contactEmail: optionalEmail,
  contactPhone: optionalPhone,
  website: z.string().trim().max(0).optional().default(""),
});

export type GuestPropertyForm = z.infer<typeof guestPropertyFormSchema>;

export { propertyFieldErrors as guestPropertyFieldErrors };

export function toGuestFieldErrors(error: z.ZodError): Record<string, string> {
  return propertyFieldErrors(error);
}
