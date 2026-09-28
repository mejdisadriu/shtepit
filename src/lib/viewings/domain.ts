/** Property viewing appointments (Phase 20) — client-safe labels. */

export const VIEWING_STATUSES = [
  "requested",
  "scheduled",
  "confirmed",
  "rescheduled",
  "completed",
  "cancelled",
  "cancelled_by_user",
  "cancelled_by_agency",
  "no_show",
  "disputed",
] as const;

export type ViewingStatus = (typeof VIEWING_STATUSES)[number];

export const VIEWING_STATUS_LABELS: Record<ViewingStatus, string> = {
  requested: "Requested",
  scheduled: "Scheduled",
  confirmed: "Confirmed",
  rescheduled: "Rescheduled",
  completed: "Completed",
  cancelled: "Cancelled",
  cancelled_by_user: "Cancelled by visitor",
  cancelled_by_agency: "Cancelled by agency",
  no_show: "No-show",
  disputed: "Disputed",
};

export const DEFAULT_VIEWING_DURATION_MINUTES = 30;

export const ACTIVE_VIEWING_STATUSES: readonly ViewingStatus[] = [
  "requested",
  "scheduled",
  "confirmed",
  "rescheduled",
];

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
