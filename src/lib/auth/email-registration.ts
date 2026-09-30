import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** True when an account row already exists for this email (any verification state). */
export async function isEmailRegistered(email: string): Promise<boolean> {
  const normalized = normalizeAuthEmail(email);
  if (!normalized) return false;

  const [row] = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalized))
    .limit(1);

  return Boolean(row);
}
