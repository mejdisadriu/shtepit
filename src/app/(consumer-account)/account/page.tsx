import Link from "next/link";

import { AccountPropertyList } from "@/components/account/account-property-list";
import { Button } from "@/components/ui/button";
import { requirePrivateSeller } from "@/lib/private-seller/guards";
import { listAccountSavedSearches } from "@/lib/marketplace/account-saved-searches";
import {
  countPrivateSellerDraftListings,
  countPrivateSellerListings,
  listPrivateSellerProperties,
} from "@/lib/private-seller/queries";

export default async function AccountOverviewPage() {
  const ctx = await requirePrivateSeller();
  const [total, drafts, savedSearchCount, recent] = await Promise.all([
    countPrivateSellerListings(ctx),
    countPrivateSellerDraftListings(ctx),
    listAccountSavedSearches(ctx.user.id).then((rows) => rows.length),
    listPrivateSellerProperties(
      ctx,
      { page: 1, pageSize: 3, sort: "updated_at", dir: "desc", q: "" },
      ctx.user.emailVerified,
    ),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Overview</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Manage your personal listings on Shtepit.com.
          </p>
        </div>
        <Button asChild>
          <Link href="/account/properties/new">Add property</Link>
        </Button>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[var(--radius-lg)] border border-border/80 bg-surface/60 px-4 py-3">
          <dt className="text-[12px] font-medium text-muted-foreground">Listings</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{total}</dd>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-border/80 bg-surface/60 px-4 py-3">
          <dt className="text-[12px] font-medium text-muted-foreground">Drafts</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{drafts}</dd>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-border/80 bg-surface/60 px-4 py-3">
          <dt className="text-[12px] font-medium text-muted-foreground">Saved searches</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{savedSearchCount}</dd>
          <Link href="/account/saved-searches" className="text-[12px] font-medium text-brand hover:underline">
            Manage alerts
          </Link>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-border/80 bg-surface/60 px-4 py-3">
          <dt className="text-[12px] font-medium text-muted-foreground">Email</dt>
          <dd className="mt-1 text-[14px] font-medium leading-snug">
            {ctx.user.email}
            {!ctx.user.emailVerified ? (
              <span className="mt-1 block text-[12px] font-normal text-amber-700 dark:text-amber-300">
                Not verified
              </span>
            ) : null}
          </dd>
        </div>
      </dl>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold">Recent listings</h2>
          {total > 0 ? (
            <Link
              href="/account/properties"
              className="text-[13px] font-medium text-brand hover:underline"
            >
              View all
            </Link>
          ) : null}
        </div>
        <AccountPropertyList items={recent.items} />
      </section>
    </div>
  );
}
