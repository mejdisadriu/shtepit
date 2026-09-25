import { z } from "zod";

import { DEFAULT_VIEWING_DURATION_MINUTES } from "@/lib/viewings/domain";

const uuid = z.string().uuid();

export const viewingScheduleSchema = z.object({
  clientId: uuid,
  propertyId: uuid,
  assignedAgentId: z.string().min(1, "Assigned agent is required."),
  startsAt: z
    .string()
    .min(1, "Date and time is required.")
    .transform((v) => new Date(v))
    .refine((d) => !Number.isNaN(d.getTime()), "Invalid date and time."),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(5)
    .max(480)
    .optional()
    .default(DEFAULT_VIEWING_DURATION_MINUTES),
  notes: z
    .string()
    .trim()
    .max(4000)
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  confirmDespiteConflicts: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .transform((v) => v === true || v === "true"),
});

export const viewingUpdateSchema = viewingScheduleSchema.partial().extend({
  confirmDespiteConflicts: viewingScheduleSchema.shape.confirmDespiteConflicts,
});

export const viewingRescheduleSchema = z.object({
  startsAt: viewingScheduleSchema.shape.startsAt,
  durationMinutes: viewingScheduleSchema.shape.durationMinutes,
  notes: viewingScheduleSchema.shape.notes,
  confirmDespiteConflicts: viewingScheduleSchema.shape.confirmDespiteConflicts,
});

export function toViewingFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !out[key]) out[key] = issue.message;
  }
  return out;
}
