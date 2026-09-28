import "server-only";

import { and, desc, eq, inArray, sql } from "drizzle-orm";

import {
  experienceReviews,
  reviewInvitations,
  reviewResponses,
  viewings,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/client";
import { runInMarketplacePublicRead } from "@/lib/db/tenant";
import type { ReviewSubjectType, ReputationSummary, PublicReviewCard } from "@/lib/reviews/domain";
import {
  computeReputationSummary,
  reviewerPublicLabel,
} from "@/lib/reviews/domain";

const PUBLIC_VERIFICATION = ["verified_viewing", "agency_confirmed"] as const;

export async function listPublicPropertyReviews(
  propertyId: string,
  options: { limit?: number; offset?: number } = {},
  db: Database,
): Promise<{ items: PublicReviewCard[]; total: number }> {
  const limit = Math.min(Math.max(options.limit ?? 8, 1), 50);
  const offset = Math.max(options.offset ?? 0, 0);

  return runInMarketplacePublicRead(db, async (tx) => {
    const where = and(
      eq(experienceReviews.propertyId, propertyId),
      eq(experienceReviews.subjectType, "property"),
      eq(experienceReviews.moderationStatus, "published"),
      inArray(experienceReviews.verificationStatus, [...PUBLIC_VERIFICATION]),
    );

    const [countRow] = await tx
      .select({ value: sql<number>`count(*)::int` })
      .from(experienceReviews)
      .where(where);

    const rows = await tx
      .select({
        id: experienceReviews.id,
        subjectType: experienceReviews.subjectType,
        overallRating: experienceReviews.overallRating,
        categoryRatings: experienceReviews.categoryRatings,
        body: experienceReviews.body,
        verificationStatus: experienceReviews.verificationStatus,
        createdAt: experienceReviews.createdAt,
        reviewerDisplayName: experienceReviews.reviewerDisplayName,
        responseBody: reviewResponses.body,
        responseCreatedAt: reviewResponses.createdAt,
      })
      .from(experienceReviews)
      .leftJoin(reviewResponses, eq(reviewResponses.reviewId, experienceReviews.id))
      .where(where)
      .orderBy(desc(experienceReviews.createdAt))
      .limit(limit)
      .offset(offset);

    const items: PublicReviewCard[] = rows.map((row) => ({
      id: row.id,
      subjectType: row.subjectType as ReviewSubjectType,
      overallRating: row.overallRating,
      categoryRatings: (row.categoryRatings ?? {}) as Record<string, number>,
      body: row.body,
      verificationStatus: row.verificationStatus as PublicReviewCard["verificationStatus"],
      createdAt: row.createdAt,
      reviewerLabel: reviewerPublicLabel(row.reviewerDisplayName),
      agencyResponse:
        row.responseBody && row.responseCreatedAt
          ? { body: row.responseBody, createdAt: row.responseCreatedAt }
          : null,
    }));

    return { items, total: Number(countRow?.value ?? 0) };
  });
}

export async function getPropertyReputationSummary(
  propertyId: string,
  db: Database,
): Promise<ReputationSummary> {
  return runInMarketplacePublicRead(db, async (tx) => {
    const rows = await tx
      .select({
        overallRating: experienceReviews.overallRating,
        categoryRatings: experienceReviews.categoryRatings,
      })
      .from(experienceReviews)
      .where(
        and(
          eq(experienceReviews.propertyId, propertyId),
          eq(experienceReviews.subjectType, "property"),
          eq(experienceReviews.moderationStatus, "published"),
          inArray(experienceReviews.verificationStatus, [...PUBLIC_VERIFICATION]),
        ),
      );

    const mapped = rows.map((r) => ({
      overallRating: r.overallRating,
      categoryRatings: (r.categoryRatings ?? {}) as Record<string, number>,
    }));

    const summary = computeReputationSummary(mapped);
    return { ...summary, verifiedCount: mapped.length, totalPublished: mapped.length };
  });
}

function isMissingReviewsSchemaError(error: unknown): boolean {
  const candidates = [error, error instanceof Error ? error.cause : null];
  for (const candidate of candidates) {
    if (candidate && typeof candidate === "object" && "code" in candidate) {
      const code = (candidate as { code?: string }).code;
      if (code === "42P01") return true;
    }
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('relation "experience_reviews" does not exist');
}

const EMPTY_PUBLIC_REVIEWS: { items: PublicReviewCard[]; total: number } = {
  items: [],
  total: 0,
};

/** Safe for marketplace listing pages when migration 0012 has not been applied yet. */
export async function loadPublicListingReviewsForPage(
  propertyId: string,
  db: Database,
  options: { limit?: number } = {},
): Promise<{ summary: ReputationSummary; reviews: { items: PublicReviewCard[]; total: number } }> {
  try {
    const [summary, reviews] = await Promise.all([
      getPropertyReputationSummary(propertyId, db),
      listPublicPropertyReviews(propertyId, { limit: options.limit ?? 8 }, db),
    ]);
    return { summary, reviews };
  } catch (error) {
    if (isMissingReviewsSchemaError(error)) {
      return { summary: computeReputationSummary([]), reviews: EMPTY_PUBLIC_REVIEWS };
    }
    throw error;
  }
}

export async function getAgencyReputationSummary(
  organizationId: string,
  db: Database,
): Promise<ReputationSummary> {
  return runInMarketplacePublicRead(db, async (tx) => {
    const rows = await tx
      .select({
        overallRating: experienceReviews.overallRating,
        categoryRatings: experienceReviews.categoryRatings,
      })
      .from(experienceReviews)
      .where(
        and(
          eq(experienceReviews.organizationId, organizationId),
          eq(experienceReviews.subjectType, "agency"),
          eq(experienceReviews.moderationStatus, "published"),
          inArray(experienceReviews.verificationStatus, [...PUBLIC_VERIFICATION]),
        ),
      );

    const mapped = rows.map((r) => ({
      overallRating: r.overallRating,
      categoryRatings: (r.categoryRatings ?? {}) as Record<string, number>,
    }));

    const summary = computeReputationSummary(mapped);
    return { ...summary, verifiedCount: mapped.length, totalPublished: mapped.length };
  });
}

export async function loadReviewInvitationByTokenHash(
  tokenHash: string,
  db: Database,
): Promise<
  | {
      invitationId: string;
      viewingId: string;
      organizationId: string;
      reviewerUserId: string;
      expiresAt: Date;
      consumedAt: Date | null;
      propertyId: string;
      agentId: string;
      status: string;
    }
  | null
> {
  const [row] = await db
    .select({
      invitationId: reviewInvitations.id,
      viewingId: reviewInvitations.viewingId,
      organizationId: reviewInvitations.organizationId,
      reviewerUserId: reviewInvitations.reviewerUserId,
      expiresAt: reviewInvitations.expiresAt,
      consumedAt: reviewInvitations.consumedAt,
      propertyId: viewings.propertyId,
      agentId: viewings.assignedAgentId,
      status: viewings.status,
    })
    .from(reviewInvitations)
    .innerJoin(
      viewings,
      and(
        eq(viewings.id, reviewInvitations.viewingId),
        eq(viewings.organizationId, reviewInvitations.organizationId),
      ),
    )
    .where(eq(reviewInvitations.tokenHash, tokenHash))
    .limit(1);

  return row ?? null;
}
