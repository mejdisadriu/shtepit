import { formatPropertyPrice } from "@/lib/properties/domain";
import type { PublicPriceHistoryEntry } from "@/lib/marketplace/public-price-history";

export function ListingPriceHistorySection({
  entries,
  currency,
}: {
  entries: PublicPriceHistoryEntry[];
  currency: string;
}) {
  if (entries.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-foreground">Price history</h2>
      <p className="text-[13px] text-muted-foreground">
        Asking price changes recorded on this listing. This is not a verified transaction history.
      </p>
      <ol className="space-y-2 border-l border-border pl-4">
        {entries.map((entry) => {
          const prev = entry.previousPrice
            ? formatPropertyPrice(entry.previousPrice, currency)
            : "—";
          const next = entry.newPrice
            ? formatPropertyPrice(entry.newPrice, currency)
            : "—";
          const date = entry.occurredAt.toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
          return (
            <li key={entry.occurredAt.toISOString()} className="text-[13px]">
              <span className="font-medium text-foreground">{date}</span>
              <span className="text-muted-foreground"> · </span>
              <span className="tabular-nums">
                {prev} → {next}
              </span>
              {entry.percentChange != null ? (
                <span
                  className={
                    entry.percentChange < 0
                      ? " ml-1 font-semibold text-emerald-600"
                      : entry.percentChange > 0
                        ? " ml-1 font-semibold text-amber-600"
                        : " ml-1 text-muted-foreground"
                  }
                >
                  ({entry.percentChange > 0 ? "+" : ""}
                  {entry.percentChange}%)
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}