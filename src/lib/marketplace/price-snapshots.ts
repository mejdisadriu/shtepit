import "server-only";

import type { AppTransaction } from "@/lib/db/tenant";
import { marketplacePriceSnapshots } from "@/lib/db/schema";

export async function recordMarketplacePriceSnapshot(
  tx: AppTransaction,
  input: {
    organizationId: string;
    propertyId: string;
    price: string;
    currency: string;
    city: string | null;
    neighborhood: string | null;
    propertyType: string | null;
    transactionType: string;
    sizeSqm: string | null;
  },
): Promise<void> {
  await tx.insert(marketplacePriceSnapshots).values({
    organizationId: input.organizationId,
    propertyId: input.propertyId,
    price: input.price,
    currency: input.currency,
    city: input.city,
    neighborhood: input.neighborhood,
    propertyType: input.propertyType,
    transactionType: input.transactionType,
    sizeSqm: input.sizeSqm,
  });
}