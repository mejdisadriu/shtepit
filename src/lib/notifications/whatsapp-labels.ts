/** Client-safe labels for WhatsApp notification preference toggles. */

export const WHATSAPP_EVENT_LABELS = {
  marketplace_inquiry: "New marketplace inquiry",
  deal_status_change: "Deal status change",
  task_reminder: "Task due reminder",
} as const;

export type WhatsAppEventLabelKey = keyof typeof WHATSAPP_EVENT_LABELS;
