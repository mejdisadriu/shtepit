/** Earth radius in kilometers (WGS84 mean). */
export const EARTH_RADIUS_KM = 6371;

/** Great-circle distance in km between two WGS84 points. */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function formatRadiusLabel(radiusKm: number): string {
  if (!Number.isFinite(radiusKm) || radiusKm <= 0) return "";
  if (radiusKm < 1) {
    const meters = Math.round(radiusKm * 1000);
    return `${meters} m`;
  }
  if (radiusKm >= 10) return `${Math.round(radiusKm)} km`;
  return `${radiusKm.toFixed(1)} km`;
}
