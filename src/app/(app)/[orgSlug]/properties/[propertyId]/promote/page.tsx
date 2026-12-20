import Link from "next/link";
import { notFound } from "next/navigation";

import { PromoteListingClient } from "@/components/properties/promote-listing-client";
import { requireOrg } from "@/lib/authz/guards";
import { env } from "@/lib/config/env";
import { getDb } from "@/lib/db/client";
import { properties } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { listActivePromotionPackages } from "@/lib/platform-admin/promotions/service";

export const dynamic = "force-dynamic";

export default async function PromoteListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; propertyId: string }>;
  searchParams: Promise<{ paid?: string; cancelled?: string; order?: string }>;
}) {
  const { orgSlug, propertyId } = await params;
  const sp = await searchParams;
  await requireOrg(orgSlug);

  const [property] = await getDb()
    .select({
      id: properties.id,
      title: properties.title,
      listingModerationStatus: properties.listingModerationStatus,
      status: properties.status,
    })
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);

  if (!property || property.id !== propertyId) notFound();

  const packages = await listActivePromotionPackages();
  const stripeConfigured = Boolean(env().STRIPE_SECRET_KEY);

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <Link href={`/${orgSlug}/properties/${propertyId}`} className="text-sm underline">
        ← Back to listing
      </Link>
      <h1 className="text-2xl font-semibold">Promote listing</h1>
      <p className="text-muted-foreground text-sm">{property.title}</p>
      {sp.paid === "1" ? (
        <p className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm">
          Payment received — your promotion activates after Stripe confirms the transaction.
          {sp.order ? ` Order ${sp.order}` : null}
        </p>
      ) : null}
      {sp.cancelled === "1" ? (
        <p className="text-sm text-muted-foreground">Checkout cancelled. No charge was made.</p>
      ) : null}
      <PromoteListingClient
        propertyId={propertyId}
        orgSlug={orgSlug}
        packages={packages}
        stripeConfigured={stripeConfigured}
        eligible={
          property.status === "active" && property.listingModerationStatus === "approved"
        }
      />
    </div>
  );
}