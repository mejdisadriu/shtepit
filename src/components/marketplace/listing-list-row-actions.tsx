"use client";

import Link from "next/link";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { useState } from "react";

import { MarketplaceInquiryForm } from "@/components/marketplace/inquiry-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const pillClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 text-[13px] font-semibold text-foreground transition hover:border-brand/50 hover:bg-brand-subtle/40";

export function ListingListRowActions({ propertyId }: { propertyId: string }) {
  const [inquiryOpen, setInquiryOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap gap-2 pt-1">
        <Link href={`/marketplace/${propertyId}`} className={pillClass}>
          View listing
          <ArrowUpRight className="size-4 shrink-0 text-brand" aria-hidden />
        </Link>
        <button type="button" className={pillClass} onClick={() => setInquiryOpen(true)}>
          <MessageCircle className="size-4 shrink-0 text-brand" aria-hidden />
          Ask a question
        </button>
      </div>

      <Dialog open={inquiryOpen} onOpenChange={setInquiryOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Ask a question</DialogTitle>
          </DialogHeader>
          <MarketplaceInquiryForm propertyId={propertyId} variant="marketplace" />
        </DialogContent>
      </Dialog>
    </>
  );
}
