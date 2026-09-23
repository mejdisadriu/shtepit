import { confirmSavedSearchByToken } from "@/lib/marketplace/saved-searches";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/misc";

export const dynamic = "force-dynamic";

export default async function ConfirmSavedSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <PageHeader title="Invalid link" description="This confirmation link is missing a token." />
        <Alert tone="danger">Use the link from your email, or save your search again.</Alert>
      </div>
    );
  }

  const result = await confirmSavedSearchByToken(token);

  if (result.ok) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <PageHeader title="Alerts activated" description="Your saved search is confirmed." />
        <Alert tone="success">
          We&apos;ll email you when a newly published listing matches your criteria (score 70%+
          with no hard mismatches).
        </Alert>
      </div>
    );
  }

  const message =
    result.code === "expired"
      ? "This confirmation link expired after 7 days. Save your search again on the marketplace."
      : result.code === "already"
        ? "This saved search is already confirmed."
        : "This confirmation link is invalid or has already been used.";

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader title="Could not confirm" />
      <Alert tone="danger">{message}</Alert>
    </div>
  );
}
