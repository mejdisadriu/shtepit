import "server-only";

import { z } from "zod";

import {
  AGENCY_REVIEW_CATEGORIES,
  AGENT_REVIEW_CATEGORIES,
  PROPERTY_REVIEW_CATEGORIES,
  REVIEW_REPORT_REASONS,
  REVIEW_SUBJECT_TYPES,
} from "@/lib/reviews/domain";

const rating = z.number().int().min(1).max(5);

const categoryRatingsSchema = z.record(z.string(), rating);

export const marketplaceViewingRequestSchema = z.object({
  propertyId: z.string().uuid(),
  preferredStartsAt: z.coerce.date(),
  durationMinutes: z.number().int().min(15).max(120).default(30),
  phone: z.string().trim().min(6).max(40),
  message: z.string().trim().max(2000).optional(),
});

export const submitExperienceReviewSchema = z.object({
  token: z.string().trim().min(16).max(128),
  subjectType: z.enum(REVIEW_SUBJECT_TYPES),
  overallRating: rating,
  categoryRatings: categoryRatingsSchema.default({}),
  body: z.string().trim().max(4000).optional(),
  displayName: z.string().trim().max(80).optional(),
});

export const reviewResponseSchema = z.object({
  reviewId: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
});

export const reviewReportSchema = z.object({
  reviewId: z.string().uuid(),
  reason: z.enum(REVIEW_REPORT_REASONS),
  details: z.string().trim().max(2000).optional(),
});

export const visitClaimSchema = z.object({
  propertyId: z.string().uuid(),
  message: z.string().trim().max(2000).optional(),
});

export function validateCategoryRatings(
  subjectType: z.infer<typeof submitExperienceReviewSchema>["subjectType"],
  categoryRatings: Record<string, number>,
): Record<string, number> {
  const allowed =
    subjectType === "property"
      ? PROPERTY_REVIEW_CATEGORIES
      : subjectType === "agency"
        ? AGENCY_REVIEW_CATEGORIES
        : AGENT_REVIEW_CATEGORIES;

  const out: Record<string, number> = {};
  for (const key of allowed) {
    const value = categoryRatings[key];
    if (value != null) out[key] = value;
  }
  if (out.overall == null && categoryRatings.overall != null) {
    out.overall = categoryRatings.overall;
  }
  return out;
}
