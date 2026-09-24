import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{6,14}$/, "Use international format, e.g. +38344123456")
  .optional()
  .or(z.literal(""));

export const notificationSettingsSchema = z
  .object({
    whatsappPhone: phoneSchema,
    whatsappConsent: z.boolean(),
    marketplaceInquiry: z.boolean(),
    dealStatusChange: z.boolean(),
    taskReminder: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const anyOn =
      data.marketplaceInquiry || data.dealStatusChange || data.taskReminder;
    if (anyOn && !data.whatsappConsent) {
      ctx.addIssue({
        code: "custom",
        message: "Consent is required before enabling WhatsApp notifications.",
        path: ["whatsappConsent"],
      });
    }
    if (anyOn && !data.whatsappPhone?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Add your WhatsApp number before enabling notifications.",
        path: ["whatsappPhone"],
      });
    }
  });

export type NotificationSettingsForm = z.infer<typeof notificationSettingsSchema>;

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !out[key]) {
      out[key] = issue.message;
    }
  }
  return out;
}
