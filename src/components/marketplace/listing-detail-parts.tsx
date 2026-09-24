import type { PublicListingDetail } from "@/lib/marketplace/queries";
import {
  formatPropertyPrice,
  PROPERTY_TYPE_LABELS,
  TRANSACTION_LABELS,
  type PropertyType,
  type TransactionType,
} from "@/lib/properties/domain";

export function AgencyTrustCard({
  agency,
  contactEmail,
  contactPhone,
}: {
  agency: PublicListingDetail["agency"];
  contactEmail: string | null;
  contactPhone: string | null;
}) {
  const showAgency = agency.showName && agency.name;
  const showContact = contactEmail || contactPhone;
  if (!showAgency && !showContact) return null;

  return (
    <div className="rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-subtle">
      {showAgency ? (
        <div className="flex items-center gap-3">
          {agency.showLogo && agency.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={agency.logo} alt="" className="size-12 rounded-lg border border-border object-cover" />
          ) : (
            <span className="flex size-12 items-center justify-center rounded-lg bg-brand-subtle font-display text-lg font-semibold text-brand">
              {agency.name!.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">Listed by</p>
            <p className="font-display text-lg font-semibold text-foreground">{agency.name}</p>
          </div>
        </div>
      ) : null}
      {showContact ? (
        <div className={`space-y-1 text-[14px] text-muted-foreground ${showAgency ? "mt-4 border-t border-border pt-4" : ""}`}>
          {contactPhone ? (
            <p>
              <span className="text-foreground">Phone:</span>{" "}
              <a href={`tel:${contactPhone.replace(/\s/g, "")}`} className="text-brand hover:underline">
                {contactPhone}
              </a>
            </p>
          ) : null}
          {contactEmail ? (
            <p>
              <span className="text-foreground">Email:</span>{" "}
              <a href={`mailto:${contactEmail}`} className="text-brand hover:underline">
                {contactEmail}
              </a>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ListingSpecStrip({ listing }: { listing: PublicListingDetail }) {
  const items: { label: string; value: string }[] = [];
  if (listing.bedrooms != null) items.push({ label: "Bedrooms", value: String(listing.bedrooms) });
  if (listing.bathrooms) items.push({ label: "Bathrooms", value: listing.bathrooms });
  if (listing.sizeSqm) items.push({ label: "Size", value: `${listing.sizeSqm} m²` });
  if (listing.propertyType && listing.propertyType in PROPERTY_TYPE_LABELS) {
    items.push({ label: "Type", value: PROPERTY_TYPE_LABELS[listing.propertyType as PropertyType] });
  }
  if (listing.furnished) items.push({ label: "Furnished", value: "Yes" });
  if (listing.parking) items.push({ label: "Parking", value: listing.parking });

  if (items.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item.label}
          className="rounded-[var(--radius-md)] border border-border bg-muted px-3 py-2 text-[13px]"
        >
          <span className="text-muted-foreground">{item.label}</span>{" "}
          <span className="font-semibold text-foreground">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function ListingPriceHeader({ listing }: { listing: PublicListingDetail }) {
  const price = formatPropertyPrice(listing.price, listing.currency) ?? "Price on request";
  const transaction = TRANSACTION_LABELS[listing.transactionType as TransactionType] ?? listing.transactionType;
  const location = [listing.neighborhood, listing.city, listing.country].filter(Boolean).join(", ");

  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-[12px] font-semibold text-brand">
          {transaction}
        </span>
      </div>
      <p className="font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-foreground sm:text-[2.5rem]">
        {price}
      </p>
      <h1 className="text-balance text-xl font-medium leading-snug text-foreground sm:text-2xl">{listing.title}</h1>
      {location ? <p className="text-[15px] text-muted-foreground">{location}</p> : null}
    </header>
  );
}
