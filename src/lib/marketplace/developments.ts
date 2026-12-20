import "server-only";

import { and, eq } from "drizzle-orm";

import { propertyDevelopments } from "@/lib/db/schema";
import { withMarketplacePublicRead } from "@/lib/db/tenant";

export async function listPublicDevelopments() {
  return withMarketplacePublicRead(async (tx) => {
    return tx
      .select()
      .from(propertyDevelopments)
      .where(
        and(
          eq(propertyDevelopments.status, "published"),
          eq(propertyDevelopments.marketplaceVisible, true),
        ),
      )
      .limit(48);
  });
}