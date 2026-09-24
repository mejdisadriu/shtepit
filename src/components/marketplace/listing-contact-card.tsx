import { MarketplaceInquiryForm } from "@/components/marketplace/inquiry-form";
import type { PublicListingDetail } from "@/lib/marketplace/queries";

export function ListingContactCard({
  listing,
  className = "",
}: {
  listing: PublicListingDetail;
  className?: string;
}) {
  const { agency, contactEmail, contactPhone } = listing;
  const showAgency = agency.showName && agency.name;
  const showPhone = Boolean(contactPhone?.trim());
  const showEmail = Boolean(contactEmail?.trim());

  return (
    <div
      className={`space-y-5 rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-raised sm:p-6 ${className}`}
    >
      <div>
        <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
          Contact the agency
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Send a message about this listing. The agency will reply by email or phone when they can.
        </p>
      </div>

      {showAgency ? (
        <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-muted/40 p-3">
          {agency.showLogo && agency.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={agency.logo} alt="" className="size-12 rounded-lg border border-border object-cover" />
          ) : (
            <span className="flex size-12 items-center justify-center rounded-lg bg-brand-subtle font-display text-lg font-semibold text-brand">
              {agency.name!.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Listed by</p>
            <p className="font-display text-lg font-semibold text-foreground">{agency.name}</p>
          </div>
        </div>
      ) : null}

      {(showPhone || showEmail) && !showAgency ? (
        <div className="space-y-1 text-[14px] text-muted-foreground">
          {showPhone ? (
            <p>
              <span className="text-foreground">Phone:</span>{" "}
              <a href={`tel:${contactPhone!.replace(/\s/g, "")}`} className="text-brand hover:underline">
                {contactPhone}
              </a>
            </p>
          ) : null}
          {showEmail ? (
            <p>
              <span className="text-foreground">Email:</span>{" "}
              <a href={`mailto:${contactEmail}`} className="text-brand hover:underline">
                {contactEmail}
              </a>
            </p>
          ) : null}
        </div>
      ) : null}

      {showPhone && showAgency ? (
        <p className="text-[14px] text-muted-foreground">
          <span className="text-foreground">Phone:</span>{" "}
          <a href={`tel:${contactPhone!.replace(/\s/g, "")}`} className="font-medium text-brand hover:underline">
            {contactPhone}
          </a>
        </p>
      ) : null}

      <MarketplaceInquiryForm propertyId={listing.id} variant="contactSidebar" />
    </div>
  );
}
