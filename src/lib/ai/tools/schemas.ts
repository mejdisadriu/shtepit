import { z } from "zod";

export const pendingConfirmationSchema = z.object({
  status: z.literal("pending_confirmation"),
  actionId: z.string().uuid(),
  toolName: z.string(),
  preview: z.string(),
  expiresAt: z.string(),
});

export const uuidField = z.string().uuid();

export const matchSummarySchema = z.object({
  id: z.string().uuid(),
  score: z.number(),
  hardPass: z.boolean(),
  property: z.object({
    id: z.string().uuid(),
    title: z.string(),
    status: z.string(),
    city: z.string().nullable(),
    price: z.string().nullable(),
    currency: z.string(),
  }),
  client: z.object({
    id: z.string().uuid(),
    name: z.string(),
    stage: z.string(),
  }),
});

export const propertyMatchCardSchema = z.object({
  propertyId: z.string().uuid(),
  clientId: z.string().uuid().optional(),
  title: z.string(),
  imageUrl: z.string().nullable(),
  priceLabel: z.string(),
  locationLabel: z.string(),
  matchScore: z.number(),
  reasons: z.array(z.string()),
  actions: z.array(
    z.object({
      type: z.literal("link"),
      label: z.string(),
      href: z.string(),
    }),
  ),
});
