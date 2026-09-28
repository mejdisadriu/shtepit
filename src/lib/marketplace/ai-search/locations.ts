/**
 * Canonical Kosovo locations for deterministic normalization (search uses ILIKE).
 */
const CITY_ALIASES: Record<string, string> = {
  prishtine: "Pristina",
  prishtina: "Pristina",
  prishtinë: "Pristina",
  pristina: "Pristina",
  peje: "Peja",
  pejë: "Peja",
  peja: "Peja",
  prizren: "Prizren",
  prizreni: "Prizren",
  gjakove: "Gjakova",
  gjakova: "Gjakova",
  gjakovë: "Gjakova",
  ferizaj: "Ferizaj",
  mitrovice: "Mitrovica",
  mitrovica: "Mitrovica",
  mitrovicë: "Mitrovica",
  gjilan: "Gjilan",
  gjilani: "Gjilan",
};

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

export function normalizeCityToken(raw: string | undefined | null): string | undefined {
  if (!raw?.trim()) return undefined;
  const key = fold(raw);
  return CITY_ALIASES[key] ?? raw.trim().replace(/\s+/g, " ");
}

export function normalizeNeighborhoodToken(raw: string | undefined | null): string | undefined {
  if (!raw?.trim()) return undefined;
  const key = fold(raw);
  return NEIGHBORHOOD_ALIASES[key] ?? raw.trim().replace(/\s+/g, " ");
}

export function detectCityInText(text: string): string | undefined {
  const folded = fold(text);
  for (const [alias, city] of Object.entries(CITY_ALIASES)) {
    const pattern = new RegExp(`(?:^|[\\s,'"n]|n')${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[\\s,.!?]|$)`, "i");
    if (pattern.test(folded) || folded.includes(alias)) {
      return city;
    }
  }
  return undefined;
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
