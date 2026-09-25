import type { PublicListingSummary } from "@/lib/marketplace/queries";
import { MarketplaceListingCard } from "@/components/marketplace/listing-card";

function ArchitecturalCatalogStrip({
  total,
  areaLabel,
}: {
  total: number;
  areaLabel: string | null;
}) {
  return (
    <div className="catalog-architectural-strip" aria-hidden>
      <div className="catalog-architectural-strip__grid" />
      <div className="relative z-[1] flex flex-wrap items-end justify-between gap-3 px-4 py-5 sm:px-6">
        <div>
          <p className="spatial-type-label">Catalog</p>
          <p className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
            {total} {total === 1 ? "property" : "properties"}
            {areaLabel ? (
              <span className="text-muted-foreground"> · {areaLabel}</span>
            ) : null}
          </p>
        </div>
        <p className="spatial-type-meta max-w-xs text-pretty text-[12px] leading-relaxed text-muted-foreground">
          Curated spatial browse — scale shifts highlight structure, not decoration.
        </p>
      </div>
    </div>
  );
}

export function MarketplaceResultsCatalog({
  items,
  areaLabel,
}: {
  items: PublicListingSummary[];
  areaLabel: string | null;
}) {
  if (items.length === 0) return null;

  const [feature, ...rest] = items;
  const secondary = rest.slice(0, 2);
  const remainder = rest.slice(2);

  return (
    <div className="space-y-6">
      <ul className="catalog-feature-grid">
        <li className="catalog-feature-grid__hero">
          <MarketplaceListingCard item={feature} layout="feature" />
        </li>
        {secondary.map((item) => (
          <li key={item.id}>
            <MarketplaceListingCard item={item} />
          </li>
        ))}
      </ul>

      {remainder.length > 0 ? (
        <>
          <ArchitecturalCatalogStrip total={items.length} areaLabel={areaLabel} />
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {remainder.map((item) => (
              <li key={item.id}>
                <MarketplaceListingCard item={item} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
