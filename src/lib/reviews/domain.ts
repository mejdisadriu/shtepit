/** Verified experience reviews — domain types and labels. */

export const REVIEW_SUBJECT_TYPES = ["property", "agency", "agent"] as const;
export type ReviewSubjectType = (typeof REVIEW_SUBJECT_TYPES)[number];

export const REVIEW_VERIFICATION_STATUSES = [
  "verified_viewing",
  "agency_confirmed",
  "unverified",
] as const;
export type ReviewVerificationStatus = (typeof REVIEW_VERIFICATION_STATUSES)[number];

export const REVIEW_MODERATION_STATUSES = [
  "published",
  "pending",
  "hidden",
  "removed",
] as const;
export type ReviewModerationStatus = (typeof REVIEW_MODERATION_STATUSES)[number];

export const REVIEW_REPORT_REASONS = [
  "fake",
  "offensive",
  "spam",
  "personal_info",
  "not_experience",
  "harassment",
  "other",
] as const;
export type ReviewReportReason = (typeof REVIEW_REPORT_REASONS)[number];

export const VERIFICATION_BADGE_LABELS: Record<
  Extract<ReviewVerificationStatus, "verified_viewing" | "agency_confirmed">,
  string
> = {
  verified_viewing: "Verified viewing",
  agency_confirmed: "Agency confirmed",
};

export const PROPERTY_REVIEW_CATEGORIES = [
  "overall",
  "listing_accuracy",
  "condition",
  "value",
  "location",
] as const;

export const AGENCY_REVIEW_CATEGORIES = [
  "communication",
  "professionalism",
  "accuracy",
  "responsiveness",
  "overall",
] as const;

export const AGENT_REVIEW_CATEGORIES = [
  "communication",
  "professionalism",
  "responsiveness",
  "knowledge",
  "overall",
] as const;

export type PublicReviewCard = {
  id: string;
  subjectType: ReviewSubjectType;
  overallRating: number;
  categoryRatings: Record<string, number>;
  body: string | null;
  verificationStatus: ReviewVerificationStatus;
  createdAt: Date;
  reviewerLabel: string;
  agencyResponse: { body: string; createdAt: Date } | null;
};

export type ReputationSummary = {
  averageRating: number | null;
  verifiedCount: number;
  totalPublished: number;
  categoryAverages: Record<string, number>;
};

export function reviewerPublicLabel(displayName: string | null | undefined): string {
  const trimmed = displayName?.trim();
  if (trimmed) {
    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0]} ${parts[parts.length - 1]!.charAt(0).toUpperCase()}.`;
    }
    return parts[0]!;
  }
  return "Verified visitor";
}

export function computeReputationSummary(
  reviews: { overallRating: number; categoryRatings: Record<string, number> }[],
): ReputationSummary {
  if (reviews.length === 0) {
    return {
      averageRating: null,
      verifiedCount: reviews.length,
      totalPublished: 0,
      categoryAverages: {},
    };
  }

  const sum = reviews.reduce((acc, r) => acc + r.overallRating, 0);
  const categoryTotals: Record<string, { sum: number; count: number }> = {};

  for (const review of reviews) {
    for (const [key, value] of Object.entries(review.categoryRatings)) {
      if (typeof value !== "number" || Number.isNaN(value)) continue;
      const bucket = categoryTotals[key] ?? { sum: 0, count: 0 };
      bucket.sum += value;
      bucket.count += 1;
      categoryTotals[key] = bucket;
    }
  }

  const categoryAverages: Record<string, number> = {};
  for (const [key, { sum: catSum, count }] of Object.entries(categoryTotals)) {
    if (count > 0) categoryAverages[key] = Math.round((catSum / count) * 10) / 10;
  }

  return {
    averageRating: Math.round((sum / reviews.length) * 10) / 10,
    verifiedCount: reviews.length,
    totalPublished: reviews.length,
    categoryAverages,
  };
}
