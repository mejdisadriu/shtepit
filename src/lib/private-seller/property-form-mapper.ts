import type { z } from "zod";

import type { accountPropertyFormSchema } from "@/lib/validation/account-property";
import { propertyFormSchema } from "@/lib/validation/properties";

type AccountParsed = z.infer<typeof accountPropertyFormSchema>;

export function accountInputToPropertyForm(
  parsed: AccountParsed,
  options: { status: "draft" | "active"; marketplaceVisible: boolean },
) {
  const whatsappPhone =
    parsed.contactPhone && /^\+[1-9]\d{6,14}$/.test(parsed.contactPhone.trim())
      ? parsed.contactPhone.trim()
      : null;

  return propertyFormSchema.parse({
    title: parsed.title,
    transactionType: parsed.transactionType,
    propertyType: parsed.propertyType,
    city: parsed.city,
    price: parsed.price ?? undefined,
    currency: parsed.currency,
    neighborhood: parsed.neighborhood ?? undefined,
    addressLine1: parsed.addressLine1 ?? undefined,
    bedrooms: parsed.bedrooms ?? undefined,
    bathrooms: parsed.bathrooms ?? undefined,
    sizeSqm: parsed.sizeSqm ?? undefined,
    floor: parsed.floor ?? undefined,
    yearBuilt: parsed.yearBuilt ?? undefined,
    furnished: parsed.furnished,
    amenities: parsed.amenities,
    description: parsed.description ?? undefined,
    status: options.status,
    marketplaceVisible: options.marketplaceVisible,
    listingAgentId: null,
    marketplaceWhatsappPhone: whatsappPhone,
  });
}