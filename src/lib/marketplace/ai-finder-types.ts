/** Client-safe types for marketplace AI finder API responses. */

export type MarketplaceAiListingCard = {
  id: string;
  href: string;
  title: string;
  location: string;
  price: string | null;
  currency: string;
  transactionType: string;
  coverImageUrl: string | null;
  bedrooms: number | null;
  bathrooms?: string | null;
  sizeSqm?: string | null;
  furnished?: boolean;
  amenities?: string[];
  matchReasons?: string[];
};

export type PropertySearchStateClient = {
  transactionType?: "rent" | "sale";
  propertyType?: string;
  city?: string;
  neighborhood?: string;
  minPrice?: number;
  maxPrice?: number;
  bedroomsMin?: number;
  bedroomsMax?: number;
  furnished?: boolean;
  requireParking?: boolean;
  requiredAmenities?: string[];
  replyLanguage?: "sq" | "en";
};

export type MarketplaceAiFinderResult =
  | {
      status: "success";
      reply: string;
      listings: MarketplaceAiListingCard[];
      sessionId?: string;
      searchState?: PropertySearchStateClient;
    }
  | { status: "not_configured"; message: string; sessionId?: string }
  | { status: "error"; message: string; sessionId?: string };
