/**
 * Deterministic free-text → structured marketplace filters.
 * Seam for Phase 5b semantic search (replace parseMarketplaceQuery implementation).
 */
import { type PropertyType } from "@/lib/crm/domain";
import { detectCityInText } from "@/lib/geo/kosovo-cities";
import type { TransactionType } from "@/lib/properties/domain";

export type ParsedMarketplaceQuery = {
  raw: string;
  transactionType?: TransactionType;
  propertyType?: PropertyType;
  city?: string;
  neighborhood?: string;
  minPrice?: number;
  maxPrice?: number;
  bedroomsMin?: number;
  bathroomsMin?: number;
  tokens: string[];
};

const RENT_KEYWORDS = /\b(rent|rental|lease|for rent)\b/i;
const SALE_KEYWORDS = /\b(sale|buy|purchase|for sale)\b/i;

const TYPE_ALIASES: Record<string, PropertyType> = {
  apartment: "apartment",
  apt: "apartment",
  flat: "apartment",
  house: "house",
  home: "house",
  villa: "villa",
  land: "land",
  plot: "land",
  commercial: "retail",
  office: "office",
  studio: "studio",
};

function parsePrice(text: string): { min?: number; max?: number } {
  const under = text.match(/(?:under|below|max|up to|<)\s*€?\s*([\d.,]+)\s*(k|m)?/i);
  if (under) {
    const base = Number(under[1]!.replace(/,/g, ""));
    const mult = under[2]?.toLowerCase() === "m" ? 1_000_000 : under[2]?.toLowerCase() === "k" ? 1_000 : 1;
    return { max: base * mult };
  }

  const over = text.match(/(?:over|above|from|min|>)\s*€?\s*([\d.,]+)\s*(k|m)?/i);
  if (over) {
    const base = Number(over[1]!.replace(/,/g, ""));
    const mult = over[2]?.toLowerCase() === "m" ? 1_000_000 : over[2]?.toLowerCase() === "k" ? 1_000 : 1;
    return { min: base * mult };
  }

  const euro = text.match(/€\s*([\d.,]+)\s*(k|m)?/i);
  if (euro) {
    const base = Number(euro[1]!.replace(/,/g, ""));
    const mult = euro[2]?.toLowerCase() === "m" ? 1_000_000 : euro[2]?.toLowerCase() === "k" ? 1_000 : 1;
    return { max: base * mult };
  }

  return {};
}

function parseBedrooms(text: string): number | undefined {
  const m = text.match(/(\d+)\s*(?:bed|bedroom|br|room)s?\b/i);
  if (m) return Number(m[1]);
  return undefined;
}

function parseBathrooms(text: string): number | undefined {
  const m = text.match(/(\d+(?:\.\d+)?)\s*bath(?:room)?s?\b/i);
  if (m) return Number(m[1]);
  return undefined;
}

function parseLocation(text: string): { city?: string; neighborhood?: string } {
  const near = text.match(/\b(?:near|in|around)\s+([a-zA-ZÀ-ÿ\s'-]{2,40})/i);
  if (near) {
    const place = near[1]!.trim().replace(/\s+(under|with|for|apartment|house).*$/i, "");
    if (place.length >= 2) return { city: place, neighborhood: place };
  }
  return {};
}

export function parseMarketplaceQuery(raw: string): ParsedMarketplaceQuery {
  const text = raw.trim();
  const lower = text.toLowerCase();
  const out: ParsedMarketplaceQuery = {
    raw: text,
    tokens: lower.split(/[^a-z0-9à-ÿ]+/i).filter((t) => t.length > 2),
  };

  if (RENT_KEYWORDS.test(text)) out.transactionType = "rent";
  else if (SALE_KEYWORDS.test(text)) out.transactionType = "sale";

  for (const [token, type] of Object.entries(TYPE_ALIASES)) {
    if (new RegExp(`\\b${token}\\b`, "i").test(text)) {
      out.propertyType = type;
      break;
    }
  }

  Object.assign(out, parsePrice(text));
  const beds = parseBedrooms(text);
  if (beds !== undefined) out.bedroomsMin = beds;
  const baths = parseBathrooms(text);
  if (baths !== undefined) out.bathroomsMin = baths;
  Object.assign(out, parseLocation(text));

  const detected = detectCityInText(text);
  if (detected) out.city = detected;

  return out;
}

export function mergeMarketplaceFilters(
  structured: Partial<ParsedMarketplaceQuery>,
  parsed: ParsedMarketplaceQuery,
): ParsedMarketplaceQuery {
  return {
    raw: parsed.raw || structured.raw || "",
    tokens: parsed.tokens,
    transactionType: structured.transactionType ?? parsed.transactionType,
    propertyType: structured.propertyType ?? parsed.propertyType,
    city: structured.city ?? parsed.city,
    neighborhood: structured.neighborhood ?? parsed.neighborhood,
    minPrice: structured.minPrice ?? parsed.minPrice,
    maxPrice: structured.maxPrice ?? parsed.maxPrice,
    bedroomsMin: structured.bedroomsMin ?? parsed.bedroomsMin,
    bathroomsMin: structured.bathroomsMin ?? parsed.bathroomsMin,
  };
}
