export const LISTING_MODERATION_STATUSES = [
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "suspended",
] as const;

export type ListingModerationStatus = (typeof LISTING_MODERATION_STATUSES)[number];

export const AGENCY_STATUSES = ["pending", "active", "suspended"] as const;
export type AgencyStatus = (typeof AGENCY_STATUSES)[number];

export const REPORT_CATEGORIES = [
  "fake",
  "incorrect_price",
  "duplicate",
  "inappropriate",
  "fraud",
  "other",
] as const;

export const REPORT_STATUSES = ["open", "in_review", "resolved", "dismissed"] as const;

export const PROMOTION_ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "failed",
  "cancelled",
  "refunded",
] as const;