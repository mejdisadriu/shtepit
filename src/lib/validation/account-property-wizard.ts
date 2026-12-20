import { z } from "zod";

import { KOSOVO_CITIES } from "@/lib/geo/kosovo-cities";
import { AMENITIES, PROPERTY_TYPES, TRANSACTION_TYPES } from "@/lib/properties/domain";

import { accountPropertyFormSchema } from "@/lib/validation/account-property";

export const WIZARD_STEPS = [
  "transaction",
  "propertyType",
  "location",
  "specs",
  "price",
  "description",
  "photos",
  "contact",
  "preview",
] as const;

export type WizardStepId = (typeof WIZARD_STEPS)[number];

export const accountPropertyWizardDraftSchema = z.object({
  propertyId: z.string().uuid().optional(),
  transactionType: z.enum(TRANSACTION_TYPES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  title: z.string().trim().max(240).optional(),
  city: z.enum(KOSOVO_CITIES).optional(),
  neighborhood: z.string().trim().max(120).optional(),
  addressLine1: z.string().trim().max(240).optional(),
  price: z.union([z.string(), z.number()]).optional(),
  currency: z.string().trim().max(8).optional(),
  bedrooms: z.union([z.string(), z.number()]).optional(),
  bathrooms: z.union([z.string(), z.number()]).optional(),
  sizeSqm: z.union([z.string(), z.number()]).optional(),
  floor: z.union([z.string(), z.number()]).optional(),
  yearBuilt: z.union([z.string(), z.number()]).optional(),
  furnished: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")])
    .optional(),
  amenities: z.array(z.enum(AMENITIES)).optional(),
  description: z.string().trim().max(12000).optional(),
  contactEmail: z.string().optional(),
  contactPhone: z.string().optional(),
  website: z.string().max(0).optional(),
});

/** Full publish uses the existing account form schema (strict). */
export const accountPropertyPublishSchema = accountPropertyFormSchema;

export function wizardStepIndex(step: WizardStepId): number {
  return WIZARD_STEPS.indexOf(step);
}

export function nextWizardStep(step: WizardStepId): WizardStepId | null {
  const i = wizardStepIndex(step);
  return i < 0 || i >= WIZARD_STEPS.length - 1 ? null : WIZARD_STEPS[i + 1]!;
}

export function prevWizardStep(step: WizardStepId): WizardStepId | null {
  const i = wizardStepIndex(step);
  return i <= 0 ? null : WIZARD_STEPS[i - 1]!;
}

export function validateWizardStep(
  step: WizardStepId,
  data: Record<string, unknown>,
): { ok: true } | { ok: false; message: string } {
  switch (step) {
    case "transaction":
      if (!data.transactionType) return { ok: false, message: "Choose sale or rent." };
      return { ok: true };
    case "propertyType":
      if (!data.propertyType) return { ok: false, message: "Choose a property type." };
      return { ok: true };
    case "location": {
      const r = z.object({ city: z.enum(KOSOVO_CITIES) }).safeParse(data);
      if (!r.success) return { ok: false, message: "Choose a city." };
      return { ok: true };
    }
    case "description": {
      const r = z.object({ title: z.string().trim().min(1) }).safeParse(data);
      if (!r.success) return { ok: false, message: "Add a listing title." };
      return { ok: true };
    }
    default:
      return { ok: true };
  }
}