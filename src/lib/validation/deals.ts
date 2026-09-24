import { z } from "zod";

import { COMMISSION_TYPES, DEAL_STATUSES } from "@/lib/deals/domain";
import { TRANSACTION_TYPES } from "@/lib/properties/domain";

export const dealListQuerySchema = z.object({
  q: z.string().trim().optional(),
  status: z.enum(DEAL_STATUSES).optional(),
  assignedAgentId: z.string().optional(),
  closeFrom: z.string().optional(),
  closeTo: z.string().optional(),
  sort: z
    .enum(["updated_at", "created_at", "expected_close_date", "actual_close_date", "status"])
    .optional()
    .default("updated_at"),
  dir: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export type DealListQuery = z.infer<typeof dealListQuerySchema>;

export const dealFormSchema = z
  .object({
    clientId: z.string().uuid(),
    propertyId: z.string().uuid(),
  transactionType: z.enum(TRANSACTION_TYPES),
  status: z.enum(DEAL_STATUSES).optional(),
  agreedPrice: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    currency: z.string().trim().min(1).max(8).default("EUR"),
    commissionType: z.enum(COMMISSION_TYPES).default("percentage"),
    commissionValue: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    expectedCloseDate: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    assignedAgentId: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    coAgentId: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    referralAgentId: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    notes: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
  })
  .strict();

export type DealForm = z.infer<typeof dealFormSchema>;

export const dealUpdateSchema = dealFormSchema
  .pick({
    agreedPrice: true,
    currency: true,
    commissionType: true,
    commissionValue: true,
    expectedCloseDate: true,
    assignedAgentId: true,
    coAgentId: true,
    referralAgentId: true,
    notes: true,
    transactionType: true,
  })
  .partial();

export type DealUpdateForm = z.infer<typeof dealUpdateSchema>;

export const dealStatusTransitionSchema = z.object({
  status: z.enum(DEAL_STATUSES),
  cancellationReason: z.string().trim().optional(),
});

export type DealStatusTransition = z.infer<typeof dealStatusTransitionSchema>;
