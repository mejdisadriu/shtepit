"use client";

import Link from "next/link";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { useState } from "react";

import { MarketplaceInquiryForm } from "@/components/marketplace/inquiry-form";
import { ListingWhatsAppPill } from "@/components/marketplace/listing-whatsapp-pill";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const pillClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 text-[13px] font-semibold text-foreground hover:border-brand/40 hover:bg-brand-subtle/50";

export function ListingListRowActions({
  propertyId,
  whatsappHref,
}: {
  propertyId: string;
  whatsappHref: string | null;
}) {
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const { t } = useMarketplaceLocale();

  return (
    <>
      <div className="flex flex-wrap gap-2 pt-1">
        {whatsappHref ? <ListingWhatsAppPill href={whatsappHref} /> : null}
        <Link href={`/marketplace/${propertyId}`} className={pillClass}>
          {t.listing.viewProperty}
          <ArrowUpRight className="size-4 shrink-0 text-brand" aria-hidden />
        </Link>
        <button type="button" className={pillClass} onClick={() => setInquiryOpen(true)}>
          <MessageCircle className="size-4 shrink-0 text-brand" aria-hidden />
          {t.contact.askQuestion}
        </button>
      </div>

      <Dialog open={inquiryOpen} onOpenChange={setInquiryOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{t.contact.askQuestion}</DialogTitle>
          </DialogHeader>
          <MarketplaceInquiryForm propertyId={propertyId} variant="marketplace" />
        </DialogContent>
      </Dialog>
    </>
  );
}
