/** Max locations in hero/header compound search (pipe-separated in `q`). */
export const MAX_MARKETPLACE_SEARCH_LOCATIONS = 5;

const SEGMENT_SPLIT = /\s*(?:\||,|;)\s*/;

export function splitLocationInput(raw: string): string[] {
  return raw
    .split(SEGMENT_SPLIT)
    .map((segment) => segment.trim())
    .filter(Boolean);
}

export function parseSearchLocationSegments(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (SEGMENT_SPLIT.test(trimmed)) {
    return splitLocationInput(trimmed).slice(0, MAX_MARKETPLACE_SEARCH_LOCATIONS);
  }
  return [trimmed];
}

export function serializeSearchLocations(segments: string[]): string {
  return segments
    .map((segment) => segment.trim())
    .filter(Boolean)
    .slice(0, MAX_MARKETPLACE_SEARCH_LOCATIONS)
    .join(" | ");
}

export function splitSearchLocationsForQuery(q: string): string[] {
  const trimmed = q.trim();
  if (!trimmed) return [];
  if (SEGMENT_SPLIT.test(trimmed)) {
    return splitLocationInput(trimmed);
  }
  return [trimmed];
}
