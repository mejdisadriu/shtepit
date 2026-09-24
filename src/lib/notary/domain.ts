/** Notary appointment workflow (Phase 10) — client-safe labels. */

export const NOTARY_APPOINTMENT_STATUSES = [
  "scheduled",
  "confirmed",
  "completed",
  "cancelled",
  "rescheduled",
] as const;

export type NotaryAppointmentStatus = (typeof NOTARY_APPOINTMENT_STATUSES)[number];

export const NOTARY_STATUS_LABELS: Record<NotaryAppointmentStatus, string> = {
  scheduled: "Scheduled",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  rescheduled: "Rescheduled",
};

export function isNotaryAppointmentStatus(value: unknown): value is NotaryAppointmentStatus {
  return (
    typeof value === "string" &&
    (NOTARY_APPOINTMENT_STATUSES as readonly string[]).includes(value)
  );
}

export function canScheduleNotaryOnDeal(dealStatus: string): boolean {
  return dealStatus === "under_contract";
}

export const ACTIVE_NOTARY_STATUSES: readonly NotaryAppointmentStatus[] = [
  "scheduled",
  "confirmed",
  "rescheduled",
];

export function isActiveNotaryAppointment(status: NotaryAppointmentStatus): boolean {
  return (ACTIVE_NOTARY_STATUSES as readonly string[]).includes(status);
}
