import { GuestListingManagePanel } from "@/components/marketplace/guest-listing-manage-panel";
import { loadGuestListingByManageToken } from "@/lib/marketplace/guest-listings";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/misc";

export const dynamic = "force-dynamic";

export default async function ManageGuestListingPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <PageHeader title="Invalid link" description="This manage link is missing a token." />
        <Alert tone="danger">Use the manage link from your confirmation email.</Alert>
      </div>
    );
  }

  const result = await loadGuestListingByManageToken(token);
  if (!result.ok) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <PageHeader title="Listing not found" />
        <Alert tone="danger">This manage link is invalid or the listing was already removed.</Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader
        title="Manage your listing"
        description="No account required — use this page to view or remove your private listing."
      />
      <div className="rounded-[var(--radius-xl)] border border-border bg-surface p-5 sm:p-6">
        <GuestListingManagePanel token={token} title={result.title} listingUrl={result.listingUrl} />
      </div>
    </div>
  );
}
