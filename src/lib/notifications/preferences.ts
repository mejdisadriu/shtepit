import "server-only";

import type { NotificationPreferencesJson } from "@/lib/db/schema";

export type WhatsAppNotificationEvent = keyof NotificationPreferencesJson;

export const WHATSAPP_NOTIFICATION_EVENTS: WhatsAppNotificationEvent[] = [
  "marketplace_inquiry",
  "deal_status_change",
  "task_reminder",
];

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferencesJson = {
  marketplace_inquiry: false,
  deal_status_change: false,
  task_reminder: false,
};

export const WHATSAPP_EVENT_LABELS: Record<WhatsAppNotificationEvent, string> = {
  marketplace_inquiry: "New marketplace inquiry",
  deal_status_change: "Deal status change",
  task_reminder: "Task due reminder",
};

export function normalizeNotificationPreferences(
  value: unknown,
): NotificationPreferencesJson {
  const base = { ...DEFAULT_NOTIFICATION_PREFERENCES };
  if (!value || typeof value !== "object") return base;
  const record = value as Record<string, unknown>;
  for (const key of WHATSAPP_NOTIFICATION_EVENTS) {
    if (typeof record[key] === "boolean") {
      base[key] = record[key];
    }
  }
  return base;
}
