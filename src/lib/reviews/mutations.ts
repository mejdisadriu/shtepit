import "server-only";

import { and, eq } from "drizzle-orm";

import { env } from "@/lib/config/env";
import type { OrgContext } from "@/lib/authz/guards";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import {
  experienceReviews,
  reviewInvitations,
  reviewModerationEvents,
  reviewReports,
  reviewResponses,
} from "@/lib/db/schema";
import { getDb } from "@/lib/db/client";
import { withOrgContext } from "@/lib/db/tenant";
import type { ReviewSubjectType, ReviewVerificationStatus } from "@/lib/reviews/domain";
import { loadReviewInvitationByTokenHash } from "@/lib/reviews/queries";
import {
  hashReviewToken,
  isReviewTokenExpired,
} from "@/lib/reviews/tokens";
import { viewingStatusAllowsVerifiedReview } from "@/lib/reviews/viewing-transitions";
import {
  submitExperienceReviewSchema,
  validateCategoryRatings,
} from "@/lib/validation/reviews";
import type { z } from "zod";

type SubmitInput = z.infer<typeof submitExperienceReviewSchema>;

export async function submitVerifiedExperienceReview(
  userId: string,
  input: SubmitInput,
): Promise<{ reviewId: string }> {
  const parsed = submitExperienceReviewSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("invalid_input", "Invalid review submission.");
  }

  const data = parsed.data;
  const tokenHash = hashReviewToken(data.token, env().AUTH_SECRET ?? "dev-review-secret");
  const invitation = await loadReviewInvitationByTokenHash(tokenHash, getDb());

  if (!invitation) {
    throw new AppError("invalid_input", "This review link is not valid.");
  }
  if (invitation.reviewerUserId !== userId) {
    throw new ForbiddenError("This review link belongs to another account.");
  }
  if (invitation.consumedAt) {
    throw new AppError("invalid_input", "This review link is no longer active.");
  }
  if (isReviewTokenExpired(invitation.expiresAt)) {
    throw new AppError("invalid_input", "This review link has expired.");
  }
  if (!viewingStatusAllowsVerifiedReview(invitation.status as never)) {
    throw new AppError("invalid_input", "This viewing is not eligible for a verified review.");
  }

  if (data.subjectType === "agent" && !invitation.agentId) {
    throw new AppError("invalid_input", "No agent is associated with this viewing.");
  }

  const verificationStatus: ReviewVerificationStatus = "verified_viewing";
  const categoryRatings = validateCategoryRatings(data.subjectType, data.categoryRatings);

  const reviewId = await withOrgContext(invitation.organizationId, async (tx) => {
    const [review] = await tx
      .insert(experienceReviews)
      .values({
        organizationId: invitation.organizationId,
        propertyId: invitation.propertyId,
        viewingId: invitation.viewingId,
        reviewerUserId: userId,
        subjectType: data.subjectType,
        agentId: data.subjectType === "agent" ? invitation.agentId : null,
        verificationStatus,
        moderationStatus: "published",
        overallRating: data.overallRating,
        categoryRatings,
        body: data.body?.trim() || null,
        reviewerDisplayName: data.displayName?.trim() || null,
      })
      .returning({ id: experienceReviews.id });

    return review!.id;
  });

  return { reviewId };
}

export async function respondToExperienceReview(
  context: OrgContext,
  reviewId: string,
  body: string,
): Promise<void> {
  if (!["owner", "admin", "manager"].includes(context.role)) {
    throw new ForbiddenError("Only agency managers can respond to reviews.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    const [review] = await tx
      .select({ id: experienceReviews.id })
      .from(experienceReviews)
      .where(
        and(
          eq(experienceReviews.organizationId, context.organization.id),
          eq(experienceReviews.id, reviewId),
        ),
      )
      .limit(1);

    if (!review) throw new NotFoundError("Review not found.");

    await tx
      .insert(reviewResponses)
      .values({
        organizationId: context.organization.id,
        reviewId,
        responderUserId: context.user.id,
        body: body.trim(),
      })
      .onConflictDoUpdate({
        target: reviewResponses.reviewId,
        set: { body: body.trim(), updatedAt: new Date(), responderUserId: context.user.id },
      });
  });
}

export async function reportExperienceReview(
  reporterUserId: string | null,
  organizationId: string,
  reviewId: string,
  reason: string,
  details?: string,
): Promise<void> {
  await withOrgContext(organizationId, async (tx) => {
    const [review] = await tx
      .select({ id: experienceReviews.id })
      .from(experienceReviews)
      .where(
        and(eq(experienceReviews.organizationId, organizationId), eq(experienceReviews.id, reviewId)),
      )
      .limit(1);
    if (!review) throw new NotFoundError("Review not found.");

    await tx.insert(reviewReports).values({
      organizationId,
      reviewId,
      reporterUserId,
      reason,
      details: details?.trim() || null,
      status: "pending",
    });
  });
}

export async function moderateExperienceReview(
  context: OrgContext,
  reviewId: string,
  action: "hide" | "restore" | "remove",
  note?: string,
): Promise<void> {
  if (!["owner", "admin"].includes(context.role)) {
    throw new ForbiddenError("Only organization admins can moderate reviews.");
  }

  const moderationStatus =
    action === "hide" ? "hidden" : action === "remove" ? "removed" : "published";

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(experienceReviews)
      .set({ moderationStatus, updatedAt: new Date() })
      .where(
        and(
          eq(experienceReviews.organizationId, context.organization.id),
          eq(experienceReviews.id, reviewId),
        ),
      );

    await tx.insert(reviewModerationEvents).values({
      organizationId: context.organization.id,
      reviewId,
      actorUserId: context.user.id,
      action: action === "restore" ? "restore" : action === "hide" ? "hide" : "remove",
      note: note?.trim() || null,
    });
  });
}
