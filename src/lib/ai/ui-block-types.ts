/** Client-safe UI block types for assistant responses (no server-only imports). */

export type UiActionLink = {
  type: "link";
  label: string;
  href: string;
};

export type PropertyMatchCard = {
  propertyId: string;
  clientId?: string;
  title: string;
  imageUrl: string | null;
  priceLabel: string;
  locationLabel: string;
  matchScore: number;
  reasons: string[];
  actions: UiActionLink[];
};

export type PropertyMatchCardsBlock = {
  type: "property_match_cards";
  clientId?: string;
  clientName?: string;
  cards: PropertyMatchCard[];
};

export type ConfirmationBlock = {
  type: "confirmation";
  actionId: string;
  toolName: string;
  preview: string;
  expiresAt: string;
};

export type SummaryHeaderBlock = {
  type: "summary_header";
  title: string;
  body: string;
};

export type UiBlock = PropertyMatchCardsBlock | ConfirmationBlock | SummaryHeaderBlock;

export type AgentUiPayload = {
  blocks: UiBlock[];
};
