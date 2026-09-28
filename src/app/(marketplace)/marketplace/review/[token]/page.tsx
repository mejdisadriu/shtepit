import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ReviewExperienceForm } from "@/components/marketplace/review-experience-form";
import { getSession } from "@/lib/auth/session";
import { env } from "@/lib/config/env";
import { getDb } from "@/lib/db/client";
import { loadReviewInvitationByTokenHash } from "@/lib/reviews/queries";
import { hashReviewToken, isReviewTokenExpired } from "@/lib/reviews/tokens";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Share your experience",
  robots: { index: false, follow: false },
};

export default async function MarketplaceReviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const session = await getSession();
  if (!session) {
    redirect(`/sign-in?next=/marketplace/review/${encodeURIComponent(token)}`);
  }

  const tokenHash = hashReviewToken(token, env().AUTH_SECRET ?? "dev-review-secret");
  const invitation = await loadReviewInvitationByTokenHash(tokenHash, getDb());
  if (!invitation || invitation.reviewerUserId !== session.user.id) {
    notFound();
  }
  if (isReviewTokenExpired(invitation.expiresAt)) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold">Link expired</h1>
        <p className="mt-2 text-[14px] text-muted-foreground">
          This review invitation is no longer valid.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
        How was your experience?
      </h1>
      <p className="mt-2 text-[14px] text-muted-foreground">
        Your review will show as ✓ Verified viewing on the listing.
      </p>
      <div className="mt-8 rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-subtle">
        <ReviewExperienceForm token={token} />
      </div>
    </div>
  );
}
