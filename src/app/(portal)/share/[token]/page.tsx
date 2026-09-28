import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BuyerShortlistPublic } from "./buyer-shortlist-public";
import { getDb } from "@/lib/db/client";
import { loadBuyerShortlistByToken } from "@/lib/agency/portals";

export const metadata: Metadata = {
  title: "Your shortlist",
  robots: { index: false, follow: false },
};

export default async function ShareShortlistPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const loaded = await loadBuyerShortlistByToken(token, getDb());
  if (!loaded) notFound();

  return (
    <BuyerShortlistPublic
      token={token}
      title={loaded.shortlist.title}
      items={loaded.items.map((i) => ({
        itemId: i.itemId,
        title: i.title,
        city: i.city,
        price: i.price,
        currency: i.currency,
        interest: i.interest,
        buyerFeedback: i.buyerFeedback,
      }))}
    />
  );
}
