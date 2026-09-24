import { z } from "zod";

import { NOTARY_APPOINTMENT_STATUSES } from "@/lib/notary/domain";

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);

export const notaryAppointmentFormSchema = z.object({
  notaryName: trimmed(1, 200),
  notaryAddress: trimmed(1, 500),
  appointmentAt: z
    .string()
    .min(1, "Appointment date and time is required.")
    .transform((v) => new Date(v))
    .refine((d) => !Number.isNaN(d.getTime()), "Invalid date and time."),
  notes: z
    .string()
    .trim()
    .max(4000)
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
});

export const notaryStatusSchema = z.object({
  status: z.enum(NOTARY_APPOINTMENT_STATUSES),
});

export const notaryRescheduleSchema = notaryAppointmentFormSchema.pick({
  notaryName: true,
  notaryAddress: true,
  appointmentAt: true,
  notes: true,
});

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !out[key]) out[key] = issue.message;
  }
  return out;
}
