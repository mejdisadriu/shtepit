import "server-only";

import { eq } from "drizzle-orm";

import { getDb, type Database } from "@/lib/db/client";
import { users, type NotificationPreferencesJson } from "@/lib/db/schema";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  normalizeNotificationPreferences,
} from "@/lib/notifications/preferences";

export type UserNotificationSettings = {
  whatsappPhone: string | null;
  whatsappConsentAt: Date | null;
  preferences: NotificationPreferencesJson;
};

export async function getUserNotificationSettings(
  userId: string,
  dbOverride?: Database,
): Promise<UserNotificationSettings> {
  const db = dbOverride ?? getDb();
  const [row] = await db
    .select({
      whatsappPhone: users.whatsappPhone,
      whatsappConsentAt: users.whatsappConsentAt,
      notificationPreferences: users.notificationPreferences,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!row) {
    return {
      whatsappPhone: null,
      whatsappConsentAt: null,
      preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    };
  }

  return {
    whatsappPhone: row.whatsappPhone,
    whatsappConsentAt: row.whatsappConsentAt,
    preferences: normalizeNotificationPreferences(row.notificationPreferences),
  };
}

export async function saveUserNotificationSettings(
  userId: string,
  input: {
    whatsappPhone: string | null;
    whatsappConsent: boolean;
    preferences: NotificationPreferencesJson;
  },
  dbOverride?: Database,
): Promise<void> {
  const db = dbOverride ?? getDb();
  const existing = await getUserNotificationSettings(userId, db);
  const phone = input.whatsappPhone?.trim() || null;
  let consentAt: Date | null = null;
  if (input.whatsappConsent && phone) {
    consentAt = existing.whatsappConsentAt ?? new Date();
  }
  const preferences = { ...DEFAULT_NOTIFICATION_PREFERENCES, ...input.preferences };

  if (!consentAt) {
    for (const key of Object.keys(preferences) as (keyof NotificationPreferencesJson)[]) {
      preferences[key] = false;
    }
  }

  await db
    .update(users)
    .set({
      whatsappPhone: phone,
      whatsappConsentAt: consentAt,
      notificationPreferences: preferences,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}
