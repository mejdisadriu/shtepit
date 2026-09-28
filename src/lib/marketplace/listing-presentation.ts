import type { PublicListingSummary } from "@/lib/marketplace/queries";
import {
  PROPERTY_TYPE_LABELS,
  type PropertyType,
} from "@/lib/properties/domain";

const CRM_GENERATED_TITLE = /^CRM WA Listing \d+$/i;
const NUMERIC_ONLY = /^\d+$/;
const GARBAGE_LOCATION = /^(dfg|test|asdf|xxx|cbncv)/i;

/** Hide obvious dev/test location strings from public discovery UI. */
export function isPresentableLocationName(city: string): boolean {
  const trimmed = city.trim();
  if (trimmed.length < 2 || trimmed.length > 48) return false;
  if (GARBAGE_LOCATION.test(trimmed)) return false;
  if (NUMERIC_ONLY.test(trimmed)) return false;
  const letters = trimmed.replace(/[^a-zA-ZÀ-ž]/g, "");
  return letters.length >= 2;
}

export function filterPresentableLocations<T extends { city: string }>(rows: T[]): T[] {
  return rows.filter((row) => isPresentableLocationName(row.city));
}

function looksLikeGeneratedTitle(title: string): boolean {
  const t = title.trim();
  if (!t) return true;
  if (CRM_GENERATED_TITLE.test(t)) return true;
  if (NUMERIC_ONLY.test(t)) return true;
  if (/^listing[\s_-]*\d+$/i.test(t)) return true;
  if (t.length <= 3) return true;
  if (!/\s/.test(t) && t.length <= 14 && !/[aeiou]/i.test(t)) return true;
  return false;
}

function propertyTypeLabel(item: PublicListingSummary): string | null {
  if (!item.propertyType || !(item.propertyType in PROPERTY_TYPE_LABELS)) return null;
  return PROPERTY_TYPE_LABELS[item.propertyType as PropertyType];
}

/** Human-facing title — does not change stored data. */
export function formatListingDisplayTitle(item: PublicListingSummary): string {
  const raw = item.title?.trim() ?? "";
  if (!looksLikeGeneratedTitle(raw)) return raw;

  const type = propertyTypeLabel(item);
  const city = item.city?.trim();
  const cityLabel = city && isPresentableLocationName(city) ? city : null;
  if (type && cityLabel) return `${type} in ${cityLabel}`;
  if (type) return type;
  if (cityLabel) return `Home in ${cityLabel}`;
  return "Property listing";
}

export function formatListingLocationLine(item: PublicListingSummary): string {
  const city = item.city?.trim();
  const neighborhood = item.neighborhood?.trim();
  const cityOk = city && isPresentableLocationName(city) ? city : null;
  const neighborhoodOk =
    neighborhood && isPresentableLocationName(neighborhood) ? neighborhood : null;
  if (cityOk && neighborhoodOk) {
    return `${cityOk.toUpperCase()} · ${neighborhoodOk.toUpperCase()}`;
  }
  if (cityOk) return cityOk.toUpperCase();
  if (neighborhoodOk) return neighborhoodOk.toUpperCase();
  return "KOSOVO";
}
