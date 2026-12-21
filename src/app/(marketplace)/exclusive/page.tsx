import type { Metadata } from "next";

import { searchPublicListings } from "@/lib/marketplace/queries";
import { marketplaceSchemaPageGuard } from "@/lib/marketplace/schema-page-guard";
import { PropertyCard3D } from "@/components/marketplace/spatial/property-card-3d";

export const metadata: Metadata = {
  title: "Exclusive properties",
  description: "Exclusive and limited-visibility listings on Shtëpit.",
};

export const dynamic = "force-dynamic";

export default async function ExclusivePage() {
  const blocked = await marketplaceSchemaPageGuard();
  if (blocked) return blocked;

  const result = await searchPublicListings({
    q: "",
    listingVisibility: "exclusive",
    sort: "newest",
    dir: "desc",
    page: 1,
    pageSize: 24,
    view: "grid",
    luxury: undefined,
  });

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-foreground">Exclusive marketplace</h1>
        <p className="max-w-2xl text-[14px] text-muted-foreground">
          Listings agencies mark as exclusive or limited visibility. Only real published properties appear
          here — no fabricated inventory.
        </p>
      </header>
      {result.items.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">No exclusive listings are published right now.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((item) => (
            <li key={item.id}>
              <PropertyCard3D item={item} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}