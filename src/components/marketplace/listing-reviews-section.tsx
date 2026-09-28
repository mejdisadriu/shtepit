import { Star } from "lucide-react";

import type { PublicReviewCard, ReputationSummary } from "@/lib/reviews/domain";
import { VERIFICATION_BADGE_LABELS } from "@/lib/reviews/domain";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={`size-3.5 ${index < rating ? "fill-brand text-brand" : "text-border"}`}
          strokeWidth={1.75}
        />
      ))}
    </span>
  );
}

function VerificationBadge({ status }: { status: PublicReviewCard["verificationStatus"] }) {
  if (status === "verified_viewing" || status === "agency_confirmed") {
    return (
      <span className="inline-flex items-center rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-foreground">
        ✓ {VERIFICATION_BADGE_LABELS[status]}
      </span>
    );
  }
  return (
    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
      Unverified experience
    </span>
  );
}

export function ListingReviewsSection({
  summary,
  reviews,
}: {
  summary: ReputationSummary;
  reviews: PublicReviewCard[];
}) {
  const hasReviews = summary.totalPublished > 0 && summary.averageRating != null;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
            Viewer experiences
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Reviews on Shtepit are based on real property experiences whenever possible.
          </p>
        </div>
        {hasReviews ? (
          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
              <Stars rating={Math.round(summary.averageRating!)} />
              <span className="font-display text-2xl font-semibold tabular-nums text-foreground">
                {summary.averageRating!.toFixed(1)}
              </span>
            </div>
            <p className="text-[12px] text-muted-foreground">
              Based on {summary.verifiedCount} verified{" "}
              {summary.verifiedCount === 1 ? "experience" : "experiences"}
            </p>
          </div>
        ) : null}
      </div>

      {!hasReviews ? (
        <div className="rounded-[var(--radius-xl)] border border-dashed border-border bg-muted/30 px-5 py-8 text-center">
          <p className="text-[14px] font-medium text-foreground">Be the first verified reviewer</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Verified reviews appear after a completed property viewing.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 shadow-subtle"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Stars rating={review.overallRating} />
                  <span className="text-[12px] font-medium text-muted-foreground">
                    {review.reviewerLabel}
                  </span>
                </div>
                <VerificationBadge status={review.verificationStatus} />
              </div>
              {review.body ? (
                <p className="mt-3 text-[14px] leading-relaxed text-foreground">{review.body}</p>
              ) : null}
              {review.agencyResponse ? (
                <div className="mt-3 rounded-[var(--radius-md)] border border-border/80 bg-muted/40 px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Agency response
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-foreground">
                    {review.agencyResponse.body}
                  </p>
                </div>
              ) : null}
              <p className="mt-2 text-[11px] text-muted-foreground">
                {review.createdAt.toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
