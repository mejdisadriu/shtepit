export type GeoPoint = { lat: number; lng: number };

export const MIN_DRAW_AREA_POINTS = 3;
export const MAX_DRAW_AREA_POINTS = 80;
export const MAX_DRAW_AREA_PARAM_LENGTH = 8000;

/** Encode polygon for URL query (`lat,lng;lat,lng`). */
export function encodeDrawAreaParam(points: GeoPoint[]): string {
  const trimmed = simplifyDrawAreaPoints(points);
  return trimmed
    .map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`)
    .join(";");
}

export function parseDrawAreaParam(raw: string | undefined): GeoPoint[] | null {
  if (!raw?.trim()) return null;
  if (raw.length > MAX_DRAW_AREA_PARAM_LENGTH) return null;

  const points: GeoPoint[] = [];
  for (const segment of raw.split(";")) {
    const part = segment.trim();
    if (!part) continue;
    const [latRaw, lngRaw] = part.split(",");
    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    points.push({ lat, lng });
  }

  if (points.length < MIN_DRAW_AREA_POINTS) return null;
  return points;
}

export function polygonBoundingBox(points: GeoPoint[]): {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
} {
  let minLat = points[0]!.lat;
  let maxLat = points[0]!.lat;
  let minLng = points[0]!.lng;
  let maxLng = points[0]!.lng;
  for (const p of points) {
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
  }
  return { minLat, maxLat, minLng, maxLng };
}

/** Ray-casting point-in-polygon (WGS84 planar approximation for small areas). */
export function pointInPolygon(lat: number, lng: number, polygon: GeoPoint[]): boolean {
  if (polygon.length < MIN_DRAW_AREA_POINTS) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]!.lng;
    const yi = polygon[i]!.lat;
    const xj = polygon[j]!.lng;
    const yj = polygon[j]!.lat;
    const intersects =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 0.0) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/** Reduce freehand noise and cap vertex count for URLs. */
export function simplifyDrawAreaPoints(points: GeoPoint[]): GeoPoint[] {
  if (points.length <= MIN_DRAW_AREA_POINTS) return [...points];

  const minGapM = 25;
  const filtered: GeoPoint[] = [];
  for (const p of points) {
    const last = filtered[filtered.length - 1];
    if (!last) {
      filtered.push(p);
      continue;
    }
    if (haversineMeters(last.lat, last.lng, p.lat, p.lng) >= minGapM) {
      filtered.push(p);
    }
  }

  if (filtered.length < MIN_DRAW_AREA_POINTS) {
    return points.slice(0, Math.max(MIN_DRAW_AREA_POINTS, points.length));
  }

  if (filtered.length <= MAX_DRAW_AREA_POINTS) return filtered;

  const step = Math.ceil(filtered.length / MAX_DRAW_AREA_POINTS);
  const sampled: GeoPoint[] = [];
  for (let i = 0; i < filtered.length; i += step) {
    sampled.push(filtered[i]!);
  }
  const last = filtered[filtered.length - 1]!;
  if (sampled[sampled.length - 1] !== last) sampled.push(last);
  return sampled.length >= MIN_DRAW_AREA_POINTS ? sampled : filtered.slice(0, MAX_DRAW_AREA_POINTS);
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return 6371000 * c;
}

export function closePolygonRing(points: GeoPoint[]): GeoPoint[] {
  if (points.length < MIN_DRAW_AREA_POINTS) return points;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  if (first.lat === last.lat && first.lng === last.lng) return points;
  return [...points, first];
}
