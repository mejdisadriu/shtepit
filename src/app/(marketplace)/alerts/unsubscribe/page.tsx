import { unsubscribeSavedSearchByToken } from "@/lib/marketplace/saved-searches";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/misc";

export const dynamic = "force-dynamic";

export default async function UnsubscribeSavedSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <PageHeader title="Invalid link" />
        <Alert tone="danger">Use the unsubscribe link from your alert email.</Alert>
      </div>
    );
  }

  const result = await unsubscribeSavedSearchByToken(token);

  if (result.ok) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <PageHeader title="Unsubscribed" description="You will not receive further marketplace alerts." />
        <Alert tone="success">This saved search has been removed from active alerts.</Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader title="Could not unsubscribe" />
      <Alert tone="danger">This unsubscribe link is invalid or has already been used.</Alert>
    </div>
  );
}
