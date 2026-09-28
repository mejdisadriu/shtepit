import type { Amenity, PropertyType, TransactionType } from "@/lib/properties/domain";
import { AMENITIES } from "@/lib/properties/domain";
import { parseMarketplaceQuery } from "@/lib/marketplace/text-search";
import {
  detectCityInText,
  detectNeighborhoodInText,
  normalizeCityToken,
} from "@/lib/marketplace/ai-search/locations";
import type { PropertySearchIntentPatch, PropertySearchState } from "@/lib/marketplace/ai-search/schema";

const AMENITY_ALIASES: Record<string, Amenity> = {
  ballkon: "balcony",
  balcony: "balcony",
  terace: "terrace",
  teraca: "terrace",
  terasë: "terrace",
  terrace: "terrace",
  oborr: "garden",
  garden: "garden",
  garazh: "garage",
  garage: "garage",
  parking: "garage",
  ashensor: "elevator",
  lift: "elevator",
  elevator: "elevator",
  pool: "pool",
  pishine: "pool",
  pishinë: "pool",
  ngrohje: "heating",
  heating: "heating",
  kondicioner: "air_conditioning",
  "air conditioning": "air_conditioning",
};

const TYPE_ALIASES: Record<string, PropertyType> = {
  banes: "apartment",
  banese: "apartment",
  banesa: "apartment",
  banesë: "apartment",
  apartament: "apartment",
  apartment: "apartment",
  flat: "apartment",
  shtepi: "house",
  shtëpi: "house",
  shpi: "house",
  house: "house",
  home: "house",
  villa: "villa",
  studio: "studio",
  land: "land",
  toke: "land",
  tokë: "land",
};

const RENT_RE =
  /\b(me qira|me qera|me qira mujore|qira|qera|for rent|rent|rental|lease)\b/i;
const SALE_RE =
  /\b(p[ëe]r shitje|me shit|shitje|for sale|sale|buy|purchase|du me ble|ble)\b/i;

function fold(input: string): string {
  return input.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function detectReplyLanguage(text: string): "sq" | "en" {
  if (/[ëç]/i.test(text)) return "sq";
  const f = fold(text);
  if (
    /\b(due|dua|po kerkoj|po kërkoj|ma gjej|banes|shtepi|shtëpi|me qira|deri|në|ne|n')\b/i.test(
      f,
    )
  ) {
    return "sq";
  }
  if (/\b(find|looking|want|need|bedroom|under|near)\b/i.test(f)) return "en";
  return "sq";
}

function parseAlbanianPrice(text: string): { min?: number; max?: number } {
  const f = fold(text);

  const mije = f.match(
    /(?:deri|max|maksimum|n[ëe]n|jo me shum[eë] se|under|up to)?\s*(\d+(?:[.,]\d+)?)\s*(?:mij[ëe]|mije|000|k)\b/i,
  );
  if (mije) {
    const base = Number(mije[1]!.replace(",", "."));
    const value = base >= 1000 ? base : base * 1000;
    return { max: value };
  }

  const deriEuro = f.match(
    /deri\s*(?:n[ëe])?\s*(\d+(?:[.,]\d+)?)\s*(?:€|euro|eur)?/i,
  );
  if (deriEuro) {
    return { max: Number(deriEuro[1]!.replace(",", ".")) };
  }

  if (/deri/i.test(f)) {
    const num = f.match(/deri[^0-9]*(\d+(?:[.,]\d+)?)/i);
    if (num) return { max: Number(num[1]!.replace(",", ".")) };
  }

  const maxWord = f.match(/maksimumi?\s*(\d+(?:[.,]\d+)?)/i);
  if (maxWord) {
    return { max: Number(maxWord[1]!.replace(",", ".")) };
  }

  const english = parseMarketplaceQuery(text);
  return { min: english.minPrice, max: english.maxPrice };
}

function parseBedrooms(text: string): { min?: number; max?: number } {
  const either = text.match(/(\d)\s*\+\s*1\s*ose\s*(\d)\s*\+\s*1/i);
  if (either) {
    const a = Number(either[1]);
    const b = Number(either[2]);
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }

  const plus = text.match(/(\d)\s*\+\s*(\d)/);
  if (plus) {
    const beds = Number(plus[1]);
    return { min: beds, max: beds + 1 };
  }

  const dhoma = fold(text).match(/(\d+)\s*(?:\+?\s*1\s*)?dho?m/i);
  if (dhoma) {
    const n = Number(dhoma[1]);
    return { min: n, max: n };
  }

  const en = text.match(/(\d+)\s*(?:bed|bedroom|br)\b/i);
  if (en) {
    const n = Number(en[1]);
    return { min: n, max: n };
  }

  if (/\b(dy|two)\s+dho/i.test(fold(text))) return { min: 2, max: 2 };
  if (/\b(tre|three)\s+dho/i.test(fold(text))) return { min: 3, max: 3 };

  return {};
}

function parseArea(text: string): { min?: number } {
  const m = fold(text).match(/(?:minimum|min|t[ëe] pakt[ëe]n)\s*(\d+)\s*(?:m2|m²|metra)/i);
  if (m) return { min: Number(m[1]) };
  const simple = fold(text).match(/(\d+)\s*(?:m2|m²|metra katror)/i);
  if (simple) return { min: Number(simple[1]) };
  return {};
}

function parseTransaction(text: string): TransactionType | undefined {
  if (RENT_RE.test(text)) return "rent";
  if (SALE_RE.test(text)) return "sale";
  return undefined;
}

function parsePropertyType(text: string): PropertyType | undefined {
  const f = fold(text);
  for (const [token, type] of Object.entries(TYPE_ALIASES)) {
    if (new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(f)) {
      return type;
    }
  }
  return undefined;
}

function parseFeatures(text: string): {
  amenities: Amenity[];
  requireParking: boolean;
  furnished?: boolean;
} {
  const f = fold(text);
  const amenities = new Set<Amenity>();
  let requireParking = false;

  for (const [alias, amenity] of Object.entries(AMENITY_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`, "i").test(f) && AMENITIES.includes(amenity)) {
      amenities.add(amenity);
      if (alias === "parking" || alias === "garazh" || alias === "garage") {
        requireParking = true;
      }
    }
  }

  let furnished: boolean | undefined;
  if (/\b(e mobiluar|i mobiluar|mobilim|mobiluar|mobilie|furnished)\b/i.test(f)) {
    furnished = true;
  }
  if (/\b(pa mobilie|e pamobiluar|unfurnished)\b/i.test(f)) {
    furnished = false;
  }
  if (/\bpa parking\b/i.test(f) || /\bparking\s+nuk\s+b[ëe]n\b/i.test(f)) {
    requireParking = true;
  }

  return { amenities: [...amenities], requireParking, furnished };
}

function parseRelativeCheaper(text: string, prior: PropertySearchState): Partial<PropertySearchIntentPatch> | null {
  const f = fold(text);
  if (!/\b(m[ëe]\s+tir[ëe]|cheaper|lower)\b/i.test(f) && !/\bt[ëe]\s+lir[ëe]\b/i.test(f)) {
    return null;
  }
  const num = f.match(/(\d+(?:[.,]\d+)?)\s*(?:€|euro|eur)?/);
  if (num) {
    return { maxPrice: Number(num[1]!.replace(",", ".")), intent: "property_search" };
  }
  if (prior.maxPrice !== undefined) {
    return { maxPrice: Math.round(prior.maxPrice * 0.9), intent: "property_search" };
  }
  return null;
}

function isShortFollowUp(text: string): boolean {
  const t = text.trim();
  return t.length < 48 && !parseTransaction(t) && !detectCityInText(t);
}

function parseFullQuery(text: string): Partial<PropertySearchIntentPatch> {
  const transactionType = parseTransaction(text) ?? null;
  const propertyType = parsePropertyType(text) ?? null;
  const city = detectCityInText(text) ?? normalizeCityToken(text) ?? null;
  const neighborhood = detectNeighborhoodInText(text) ?? null;
  const price = parseAlbanianPrice(text);
  const beds = parseBedrooms(text);
  const area = parseArea(text);
  const features = parseFeatures(text);

  const nearCenter = /\b(af[ëe]r qendr[ëe]s|te qendra|pran[ëe] qendr[ëe]s|near center|near centre)\b/i.test(
    text,
  );

  return {
    transactionType,
    propertyType,
    city,
    neighborhood: neighborhood ?? (nearCenter ? "Qendra" : null),
    minPrice: price.min ?? null,
    maxPrice: price.max ?? null,
    bedroomsMin: beds.min ?? null,
    bedroomsMax: beds.max ?? null,
    minSizeSqm: area.min ?? null,
    furnished: features.furnished ?? null,
    requiredAmenities: features.amenities.length ? features.amenities : undefined,
    requireParking: features.requireParking || undefined,
  };
}

function inferTransactionFromPrice(
  transactionType: TransactionType | undefined,
  maxPrice: number | undefined,
): TransactionType | undefined {
  if (transactionType) return transactionType;
  if (maxPrice === undefined) return undefined;
  if (maxPrice <= 5000) return "rent";
  if (maxPrice >= 20000) return "sale";
  return undefined;
}

function parseFullQueryWithInference(text: string): Partial<PropertySearchIntentPatch> {
  const base = parseFullQuery(text);
  const tx = inferTransactionFromPrice(
    base.transactionType ?? undefined,
    base.maxPrice ?? undefined,
  );
  return { ...base, transactionType: tx ?? base.transactionType ?? null };
}

/**
 * Deterministic parse — returns a patch and whether we can skip Claude.
 */
export function tryDeterministicParse(
  message: string,
  prior: PropertySearchState,
): { patch: PropertySearchIntentPatch; confident: boolean; language: "sq" | "en" } {
  const text = message.trim();
  const language = detectReplyLanguage(text);
  const f = fold(text);

  const reset = /^(kërkim i ri|kerkim i ri|new search|fillo nga e reja)\b/i.test(text);
  const correction = /^jo[,.]?\s*/i.test(text);
  const stripped = text.replace(/^jo[,.]?\s*/i, "");

  const patch: PropertySearchIntentPatch = {
    intent: "property_search",
    reset,
    replyLanguage: language,
  };

  if (reset) {
    Object.assign(patch, parseFullQueryWithInference(stripped || text));
    return {
      patch,
      confident: Boolean(patch.city || patch.transactionType || patch.maxPrice),
      language,
    };
  }

  if (isShortFollowUp(text) && Object.keys(prior).length > 0) {
    const relative = parseRelativeCheaper(text, prior);
    if (relative?.maxPrice !== undefined) {
      patch.maxPrice = relative.maxPrice;
      return { patch, confident: true, language };
    }

    const hood = detectNeighborhoodInText(correction ? stripped : text);
    if (hood) {
      patch.neighborhood = hood;
      return { patch, confident: true, language };
    }

    const features = parseFeatures(text);
    if (features.amenities.length > 0 || features.requireParking || features.furnished !== undefined) {
      patch.requiredAmenities = features.amenities;
      patch.requireParking = features.requireParking || undefined;
      patch.furnished = features.furnished ?? null;
      return { patch, confident: true, language };
    }

    const price = parseAlbanianPrice(correction ? stripped : text);
    if (price.max !== undefined || price.min !== undefined) {
      patch.maxPrice = price.max ?? null;
      patch.minPrice = price.min ?? null;
      return { patch, confident: true, language };
    }

    const beds = parseBedrooms(text);
    if (beds.min !== undefined) {
      patch.bedroomsMin = beds.min ?? null;
      patch.bedroomsMax = beds.max ?? null;
      return { patch, confident: true, language };
    }
  }

  if (correction && detectNeighborhoodInText(stripped)) {
    Object.assign(patch, parseFullQueryWithInference(stripped));
  } else {
    Object.assign(patch, parseFullQueryWithInference(correction ? stripped : text));
  }

  const hasCore =
    patch.transactionType ||
    patch.propertyType ||
    patch.city ||
    patch.neighborhood ||
    patch.maxPrice !== undefined ||
    patch.minPrice !== undefined ||
    patch.bedroomsMin !== undefined;

  const vagueCheap =
    /\b(t[ëe] lir[ëe]|cheap|affordable|lire)\b/i.test(f) &&
    !patch.maxPrice &&
    patch.city;

  if (vagueCheap) {
    patch.intent = "ask_clarification";
    patch.clarificationQuestion =
      language === "sq"
        ? "Patjetër 😊 Çfarë buxheti ke përafërsisht (në €)?"
        : "What budget range should I use (in €)?";
    return { patch, confident: true, language };
  }

  return { patch, confident: Boolean(hasCore), language };
}
