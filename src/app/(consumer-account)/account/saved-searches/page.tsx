import { AccountSavedSearchesPanel } from "@/components/account/account-saved-searches-panel";
import { listAccountSavedSearches } from "@/lib/marketplace/account-saved-searches";
import { EMPTY_SAVED_SEARCH_CRITERIA } from "@/lib/marketplace/saved-search-criteria";
import { requirePrivateSeller } from "@/lib/private-seller/guards";

export default async function AccountSavedSearchesPage() {
  const ctx = await requirePrivateSeller();
  const searches = await listAccountSavedSearches(ctx.user.id);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Saved searches</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Get emailed when a new listing matches — powered by the same matcher as CRM alerts.
        </p>
      </header>
      <AccountSavedSearchesPanel searches={searches} prefill={EMPTY_SAVED_SEARCH_CRITERIA} />
    </div>
  );
}