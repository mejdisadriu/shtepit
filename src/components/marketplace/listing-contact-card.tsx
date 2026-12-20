import { Flag } from "lucide-react";

import { MarketplaceInquiryForm } from "@/components/marketplace/inquiry-form";
import { ListingWhatsAppPill } from "@/components/marketplace/listing-whatsapp-pill";
import { RequestViewingForm } from "@/components/marketplace/request-viewing-form";
import { ListingComingSoonButton } from "@/components/marketplace/listing-coming-soon-control";
import { env } from "@/lib/config/env";
import { buildListingWhatsAppHrefForListing } from "@/lib/marketplace/whatsapp-inquiry";
import type { PublicListingDetail } from "@/lib/marketplace/queries";

export function ListingContactCard({
  listing,
  className = "",
  showReportBelow = false,
}: {
  listing: PublicListingDetail;
  className?: string;
  showReportBelow?: boolean;
}) {
  const { agency, contactPhone } = listing;
  const showAgency = agency.showName && agency.name;
  const showPhone = Boolean(contactPhone?.trim());
  const whatsappHref = buildListingWhatsAppHrefForListing(listing, env().APP_URL);
  const contactTitle = showAgency ? "Contact the agency" : "Contact the seller";
  const contactHint = showAgency
    ? "Send a message about this listing. The agency will reply by email or phone when they can."
    : "Send a message about this listing. The private seller will reply by email or phone when they can.";

  return (
    <div className={className}>
      <div className="space-y-5 rounded-[var(--radius-xl)] p-5 sm:p-6 liquid-glass liquid-glass-material-architectural liquid-glass-depth-4 liquid-glass--solid relative">
        <div className="liquid-glass__edge" aria-hidden />
        <div className="liquid-glass__reflection" aria-hidden />
        <div className="liquid-glass__sheen" aria-hidden />
        <div>
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
            {contactTitle}
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            {contactHint}
          </p>
        </div>

        {showAgency ? (
          <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-muted/50 p-3">
            {agency.showLogo && agency.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={agency.logo} alt="" className="size-11 rounded-md border border-border object-cover" />
            ) : (
              <span className="flex size-11 items-center justify-center rounded-md bg-brand-subtle font-display text-base font-semibold text-brand">
                {agency.name!.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Listed by
              </p>
              <p className="font-display text-[17px] font-semibold text-foreground">{agency.name}</p>
            </div>
          </div>
        ) : null}

        {showPhone ? (
          <p className="text-[14px] text-muted-foreground">
            <span className="text-foreground">Phone:</span>{" "}
            <a href={`tel:${contactPhone!.replace(/\s/g, "")}`} className="font-medium text-brand hover:underline">
              {contactPhone}
            </a>
          </p>
        ) : null}

        {whatsappHref ? <ListingWhatsAppPill href={whatsappHref} className="w-full" /> : null}

        <hr className="border-border" />

        <RequestViewingForm propertyId={listing.id} />

        <MarketplaceInquiryForm propertyId={listing.id} variant="contactSidebar" />
      </div>

      {showReportBelow ? (
        <div className="mt-3 flex justify-center">
          <ListingComingSoonButton variant="link">
            <Flag className="size-3.5" aria-hidden />
            Report listing
          </ListingComingSoonButton>
        </div>
      ) : null}
    </div>
  );
}
