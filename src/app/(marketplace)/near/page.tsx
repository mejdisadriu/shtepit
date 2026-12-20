import type { Metadata } from "next";

import { NearPlacesSearchForm } from "@/components/marketplace/near-places-search-form";

export const metadata: Metadata = {
  title: "Search near places",
  description: "Find properties near universities, hospitals, and other reference points in Kosovo.",
};

export default function NearPlacesPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground">Search near places</h1>
      <p className="max-w-2xl text-[14px] text-muted-foreground">
        Uses curated public reference coordinates per city. Distances are straight-line unless OSRM is
        configured on the server for travel times.
      </p>
      <NearPlacesSearchForm />
    </div>
  );
}