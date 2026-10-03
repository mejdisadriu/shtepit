import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

export type SellerProfile = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  phoneVerified: boolean;
  nameChangedAt: Date | null;
  canChangeName: boolean;
  nameChangeAvailableAt: Date | null;
};

const NAME_CHANGE_COOLDOWN_DAYS = 30;

export function nameChangeCooldownMs(): number {
  return NAME_CHANGE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
}

export async function getSellerProfile(userId: string): Promise<SellerProfile | null> {
  const [row] = await getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      emailVerified: users.emailVerified,
      phone: users.whatsappPhone,
      phoneVerified: users.phoneVerified,
      nameChangedAt: users.nameChangedAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!row) return null;

  const cooldownMs = nameChangeCooldownMs();
  const lastChange = row.nameChangedAt?.getTime() ?? 0;
  const canChangeName = !row.nameChangedAt || Date.now() - lastChange >= cooldownMs;
  const nameChangeAvailableAt =
    row.nameChangedAt && !canChangeName
      ? new Date(lastChange + cooldownMs)
      : null;

  return {
    ...row,
    phone: row.phone ?? null,
    canChangeName,
    nameChangeAvailableAt,
  };
}
