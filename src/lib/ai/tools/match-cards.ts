import "server-only";

import type { OrgContext } from "@/lib/authz/guards";
import type { PropertyMatchCard } from "@/lib/ai/ui-block-types";
import type { MatchListItem } from "@/lib/matching/match-list-item";
import { formatPropertyPrice } from "@/lib/properties/domain";
import { listPropertyMedia } from "@/lib/properties/queries/properties";

function locationLabel(city: string | null, neighborhood: string | null): string {
  return [neighborhood, city].filter(Boolean).join(", ") || "Location not set";
}

function reasonsFromExplanation(explanation: MatchListItem["explanation"]): string[] {
  const lines = [
    ...explanation.strengths,
    ...explanation.mismatches.map((m) => `Mismatch: ${m}`),
  ];
  return lines.slice(0, 6);
}

export async function buildPropertyMatchCards(
  org: OrgContext,
  matches: MatchListItem[],
  options?: { clientId?: string; clientName?: string },
): Promise<PropertyMatchCard[]> {
  const orgSlug = org.organization.slug;
  const cards: PropertyMatchCard[] = [];

  for (const match of matches) {
    let imageUrl: string | null = null;
    try {
      const media = await listPropertyMedia(org.organization.id, match.property.id);
      const cover = media.find((m) => m.isCover) ?? media[0];
      imageUrl = cover?.url ?? null;
    } catch {
      imageUrl = null;
    }

    cards.push({
      propertyId: match.property.id,
      clientId: options?.clientId ?? match.client.id,
      title: match.property.title,
      imageUrl,
      priceLabel:
        formatPropertyPrice(match.property.price, match.property.currency) ??
        "Price on request",
      locationLabel: locationLabel(match.property.city, null),
      matchScore: match.score,
      reasons: reasonsFromExplanation(match.explanation),
      actions: [
        {
          type: "link",
          label: "View listing",
          href: `/${orgSlug}/properties/${match.property.id}`,
        },
        {
          type: "link",
          label: "View client",
          href: `/${orgSlug}/clients/${options?.clientId ?? match.client.id}`,
        },
      ],
    });
  }

  return cards;
}
