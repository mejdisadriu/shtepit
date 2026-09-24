import "server-only";

import { eq } from "drizzle-orm";

import { getDb, type Database } from "@/lib/db/client";
import { users, type NotificationPreferencesJson } from "@/lib/db/schema";
import {
  normalizeNotificationPreferences,
  type WhatsAppNotificationEvent,
} from "@/lib/notifications/preferences";
import { sendWhatsAppMessage } from "@/lib/whatsapp/send";
import type { WhatsAppProvider } from "@/lib/whatsapp/types";

export type AgentWhatsAppSettings = {
  whatsappPhone: string | null;
  whatsappConsentAt: Date | null;
  preferences: NotificationPreferencesJson;
};

export async function getAgentWhatsAppSettings(
  userId: string,
  dbOverride?: Database,
): Promise<AgentWhatsAppSettings | null> {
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

  if (!row) return null;

  return {
    whatsappPhone: row.whatsappPhone,
    whatsappConsentAt: row.whatsappConsentAt,
    preferences: normalizeNotificationPreferences(row.notificationPreferences),
  };
}

export type MaybeNotifyResult =
  | { sent: false; reason: "no_user" | "no_phone" | "no_consent" | "pref_off" }
  | { sent: true; delivered: boolean };

export async function maybeNotifyAgentWhatsApp(input: {
  userId: string;
  event: WhatsAppNotificationEvent;
  text: string;
  provider?: WhatsAppProvider;
  db?: Database;
}): Promise<MaybeNotifyResult> {
  const settings = await getAgentWhatsAppSettings(input.userId, input.db);
  if (!settings) return { sent: false, reason: "no_user" };
  if (!settings.whatsappPhone?.trim()) return { sent: false, reason: "no_phone" };
  if (!settings.whatsappConsentAt) return { sent: false, reason: "no_consent" };
  if (!settings.preferences[input.event]) return { sent: false, reason: "pref_off" };

  const result = await sendWhatsAppMessage(
    { to: settings.whatsappPhone, text: input.text },
    input.provider,
  );

  return { sent: true, delivered: result.delivered };
}

export type ConsentWhatsAppResult =
  | { sent: false; reason: "no_phone" | "no_consent" }
  | { sent: true; delivered: boolean };

/** Agent CRM match alerts: consent + number only (no per-event preference gate). */
export async function sendAgentWhatsAppIfConsented(input: {
  userId: string;
  text: string;
  provider?: WhatsAppProvider;
  db?: Database;
}): Promise<ConsentWhatsAppResult> {
  const settings = await getAgentWhatsAppSettings(input.userId, input.db);
  if (!settings?.whatsappPhone?.trim()) return { sent: false, reason: "no_phone" };
  if (!settings.whatsappConsentAt) return { sent: false, reason: "no_consent" };

  const result = await sendWhatsAppMessage(
    { to: settings.whatsappPhone, text: input.text },
    input.provider,
  );
  return { sent: true, delivered: result.delivered };
}

export async function sendClientWhatsAppIfConsented(
  client: { whatsappPhone: string | null; whatsappConsentAt: Date | null },
  text: string,
  provider?: WhatsAppProvider,
): Promise<ConsentWhatsAppResult> {
  if (!client.whatsappPhone?.trim()) return { sent: false, reason: "no_phone" };
  if (!client.whatsappConsentAt) return { sent: false, reason: "no_consent" };

  const result = await sendWhatsAppMessage({ to: client.whatsappPhone, text }, provider);
  return { sent: true, delivered: result.delivered };
}
