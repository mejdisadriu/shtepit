/**
 * Canonical Kosovo locations for deterministic normalization (search uses ILIKE).
 */
export {
  detectCityInText,
  normalizeCityToken,
  resolveKosovoCity,
} from "@/lib/geo/kosovo-cities";

const NEIGHBORHOOD_ALIASES: Record<string, string> = {
  ulpiana: "Ulpiana",
  ulpianë: "Ulpiana",
  ulpiane: "Ulpiana",
  dardania: "Dardania",
  dardani: "Dardania",
  qendra: "Qendra",
  center: "Qendra",
  qendër: "Qendra",
  qender: "Qendra",
  arbëria: "Arbëria",
  arberia: "Arbëria",
  veterniku: "Veternik",
  veternik: "Veternik",
  kalabria: "Kalabria",
  dragodan: "Dragodan",
  bregu: "Bregu i Diellit",
  "bregu i diellit": "Bregu i Diellit",
};

function fold(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export function normalizeNeighborhoodToken(raw: string | undefined | null): string | undefined {
  if (!raw?.trim()) return undefined;
  const key = fold(raw);
  return NEIGHBORHOOD_ALIASES[key] ?? raw.trim().replace(/\s+/g, " ");
}

export function detectNeighborhoodInText(text: string): string | undefined {
  const folded = fold(text);
  for (const [alias, hood] of Object.entries(NEIGHBORHOOD_ALIASES)) {
    if (folded.includes(alias.replace(/\s+/g, " "))) {
      return hood;
    }
  }
  return undefined;
}
