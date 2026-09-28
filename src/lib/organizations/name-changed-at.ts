import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { organizations } from "@/lib/db/schema";

/** Reads rename cooldown timestamp; returns null if column is not migrated yet. */
export async function getOrganizationNameChangedAt(
  organizationId: string,
): Promise<Date | null> {
  try {
    const [row] = await getDb()
      .select({ nameChangedAt: organizations.nameChangedAt })
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .limit(1);
    return row?.nameChangedAt ?? null;
  } catch {
    return null;
  }
}
