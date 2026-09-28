/**
 * Marketplace publish checklist — pure rules, safe for tests and UI.
 */

export type PublishReadinessInput = {
  title: string;
  status: string;
  price: string | number | null;
  city: string | null;
  description: string | null;
  mediaCount: number;
  orgMarketplaceEnabled: boolean;
  marketplaceVisible: boolean;
  listingAgentId: string | null;
};

export type PublishCheckItem = {
  key: string;
  label: string;
  ok: boolean;
  hint?: string;
};

export function evaluatePublishReadiness(input: PublishReadinessInput): {
  ready: boolean;
  score: number;
  items: PublishCheckItem[];
} {
  const items: PublishCheckItem[] = [
    {
      key: "org_marketplace",
      label: "Organization marketplace publishing enabled",
      ok: input.orgMarketplaceEnabled,
      hint: "Enable in Settings → Marketplace.",
    },
    {
      key: "visible",
      label: "Listing marked visible on marketplace",
      ok: input.marketplaceVisible,
    },
    {
      key: "status",
      label: "Property status is Active",
      ok: input.status === "active",
      hint: "Set status to Active when the listing is ready to go live.",
    },
    {
      key: "title",
      label: "Title present",
      ok: input.title.trim().length >= 3,
    },
    {
      key: "price",
      label: "Price set",
      ok: input.price !== null && input.price !== "" && Number(input.price) > 0,
    },
    {
      key: "city",
      label: "City set",
      ok: Boolean(input.city?.trim()),
    },
    {
      key: "photos",
      label: "At least one photo",
      ok: input.mediaCount >= 1,
    },
    {
      key: "description",
      label: "Description (min. 40 characters)",
      ok: (input.description?.trim().length ?? 0) >= 40,
    },
    {
      key: "agent",
      label: "Listing agent assigned",
      ok: Boolean(input.listingAgentId),
      hint: "Buyers see who to contact; routing uses this agent by default.",
    },
  ];

  const passed = items.filter((i) => i.ok).length;
  const score = Math.round((passed / items.length) * 100);
  const blocking = items.filter((i) => !i.ok && i.key !== "agent");
  return { ready: blocking.length === 0, score, items };
}
