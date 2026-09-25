/** Property viewing appointments (Phase 20) — client-safe labels. */

export const VIEWING_STATUSES = [
  "scheduled",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
] as const;

export type ViewingStatus = (typeof VIEWING_STATUSES)[number];

export const VIEWING_STATUS_LABELS: Record<ViewingStatus, string> = {
  scheduled: "Scheduled",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export const DEFAULT_VIEWING_DURATION_MINUTES = 30;

export const ACTIVE_VIEWING_STATUSES: readonly ViewingStatus[] = ["scheduled", "confirmed"];

export function isViewingStatus(value: unknown): value is ViewingStatus {
  return typeof value === "string" && (VIEWING_STATUSES as readonly string[]).includes(value);
}

export function parseViewingStatus(value: string): ViewingStatus {
  if (isViewingStatus(value)) return value;
  return "scheduled";
}

export function isActiveViewingStatus(status: ViewingStatus): boolean {
  return (ACTIVE_VIEWING_STATUSES as readonly string[]).includes(status);
}

export function viewingEndTime(startsAt: Date, durationMinutes: number): Date {
  return new Date(startsAt.getTime() + durationMinutes * 60_000);
}
