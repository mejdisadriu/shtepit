import "server-only";

import { env } from "@/lib/config/env";

export type TravelMode = "walking" | "driving" | "cycling";

export type TravelTimeResult =
  | { ok: true; durationSeconds: number; distanceMeters: number; mode: TravelMode }
  | { ok: false; reason: "not_configured" | "unavailable" | "error" };

/**
 * Optional OSRM routing. Set OSRM_BASE_URL (e.g. https://router.project-osrm.org).
 */
export async function fetchTravelTime(options: {
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  mode: TravelMode;
  signal?: AbortSignal;
}): Promise<TravelTimeResult> {
  const base = env().OSRM_BASE_URL?.replace(/\/$/, "");
  if (!base) return { ok: false, reason: "not_configured" };

  const profile =
    options.mode === "walking"
      ? "foot"
      : options.mode === "cycling"
        ? "bike"
        : "car";
  const url = `${base}/route/v1/${profile}/${options.fromLng},${options.fromLat};${options.toLng},${options.toLat}?overview=false`;

  try {
    const res = await fetch(url, { signal: options.signal, next: { revalidate: 3600 } });
    if (!res.ok) return { ok: false, reason: "unavailable" };
    const json = (await res.json()) as {
      routes?: { duration: number; distance: number }[];
    };
    const route = json.routes?.[0];
    if (!route) return { ok: false, reason: "unavailable" };
    return {
      ok: true,
      durationSeconds: route.duration,
      distanceMeters: route.distance,
      mode: options.mode,
    };
  } catch {
    return { ok: false, reason: "error" };
  }
}