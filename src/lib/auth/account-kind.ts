import "server-only";

import { eq, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

export type AccountKind = "private" | "agency";

export async function setAccountKindByEmail(
  email: string,
  kind: AccountKind,
): Promise<void> {
  const normalized = email.trim().toLowerCase();
  await getDb()
    .update(users)
    .set({ accountKind: kind, updatedAt: new Date() })
    .where(eq(sql`lower(${users.email})`, normalized));
}

export async function setAccountKindForUser(
  userId: string,
  kind: AccountKind,
): Promise<void> {
  await getDb()
    .update(users)
    .set({ accountKind: kind, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

export async function getAccountKindForUser(userId: string): Promise<AccountKind | null> {
  const [row] = await getDb()
    .select({ accountKind: users.accountKind })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row?.accountKind ?? null;
}
