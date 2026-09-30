import type { Metadata } from "next";

import { GuestPrivateListingForm } from "@/components/marketplace/guest-private-listing-form";
import { PageHeader } from "@/components/ui/misc";

export const metadata: Metadata = {
  title: "List your property",
  description:
    "Publish a private seller listing on Shtepit.com — no account required. Confirm by email.",
  robots: { index: true, follow: true },
};

export const dynamic = "force-dynamic";

export default function MarketplaceListPropertyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="List your property"
        description="Private sellers can publish for free — no login or signup. Confirm by email, then your listing goes live as a private listing."
      />
      <div className="rounded-[var(--radius-xl)] border border-border/80 bg-surface/80 p-5 sm:p-7 liquid-glass liquid-glass-material-architectural liquid-glass-depth-3 relative">
        <div className="liquid-glass__edge" aria-hidden />
        <GuestPrivateListingForm />
      </div>
    </div>
  );
}
