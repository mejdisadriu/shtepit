import Link from "next/link";

import { confirmGuestListingByToken } from "@/lib/marketplace/guest-listings";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/misc";

export const dynamic = "force-dynamic";

export default async function ConfirmGuestListingPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <PageHeader title="Invalid link" description="This confirmation link is missing a token." />
        <Alert tone="danger">Use the link from your email, or submit your listing again.</Alert>
      </div>
    );
  }

  const result = await confirmGuestListingByToken(token);

  if (result.ok) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <PageHeader
          title="Listing published"
          description="Your private listing is live on Shtëpit — no account needed."
        />
        <Alert tone="success">
          Buyers can find your property on the marketplace. Check your email for a manage link to
          remove it later.
        </Alert>
        <p>
          <Link href={result.listingUrl} className="font-medium text-brand hover:underline">
            View your listing
          </Link>
        </p>
      </div>
    );
  }

  const message =
    result.code === "expired"
      ? "This confirmation link expired after 7 days. Submit your listing again."
      : result.code === "already"
        ? "This listing was already confirmed. Check your email for the manage link."
        : "This confirmation link is invalid or has already been used.";

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader title="Could not publish" />
      <Alert tone="danger">{message}</Alert>
      <p>
        <Link href="/marketplace/list" className="font-medium text-brand hover:underline">
          Submit a listing
        </Link>
      </p>
    </div>
  );
}
