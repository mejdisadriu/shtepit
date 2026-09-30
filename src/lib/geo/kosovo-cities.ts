/**
 * Canonical Kosovo municipalities for listings and search filters.
 * Client-safe — no secrets.
 */
import { ilike, or, type SQL } from "drizzle-orm";
import type { AnyColumn } from "drizzle-orm";

/** Official municipalities (Albanian names). Stored value on new listings. */
export const KOSOVO_CITIES = [
  "Deçan",
  "Dragash",
  "Ferizaj",
  "Fushë Kosovë",
  "Gjakovë",
  "Gjilan",
  "Gllogoc",
  "Graçanicë",
  "Hani i Elezit",
  "Istog",
  "Junik",
  "Kaçanik",
  "Kamenicë",
  "Klinë",
  "Kllokot",
  "Leposaviq",
  "Lipjan",
  "Malishevë",
  "Mamushë",
  "Mitrovicë",
  "Mitrovicë e Veriut",
  "Novobërdë",
  "Obiliq",
  "Partesh",
  "Pejë",
  "Podujevë",
  "Prishtinë",
  "Prizren",
  "Rahovec",
  "Ranillug",
  "Skenderaj",
  "Shtime",
  "Shtërpcë",
  "Suharekë",
  "Viti",
  "Vushtrri",
  "Zubin Potok",
  "Zveçan",
] as const;

export type KosovoCity = (typeof KOSOVO_CITIES)[number];

const CITY_SET = new Set<string>(KOSOVO_CITIES);

export function isKosovoCity(value: string): value is KosovoCity {
  return CITY_SET.has(value);
}

/** Cities shown first in pickers (major markets). */
export const KOSOVO_CITIES_POPULAR: KosovoCity[] = [
  "Prishtinë",
  "Prizren",
  "Pejë",
  "Ferizaj",
  "Gjakovë",
  "Mitrovicë",
  "Gjilan",
  "Podujevë",
  "Fushë Kosovë",
  "Vushtrri",
];

export function sortedKosovoCitiesForPicker(): KosovoCity[] {
  const popular = new Set(KOSOVO_CITIES_POPULAR);
  const rest = KOSOVO_CITIES.filter((c) => !popular.has(c)).sort((a, b) =>
    a.localeCompare(b, "sq"),
  );
  return [...KOSOVO_CITIES_POPULAR, ...rest];
}

function fold(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

/** Spelling variants → canonical municipality name. */
const CITY_ALIASES: Record<string, KosovoCity> = {
  prishtine: "Prishtinë",
  prishtina: "Prishtinë",
  prishtinë: "Prishtinë",
  pristina: "Prishtinë",
  peje: "Pejë",
  pejë: "Pejë",
  peja: "Pejë",
  prizren: "Prizren",
  prizreni: "Prizren",
  gjakove: "Gjakovë",
  gjakova: "Gjakovë",
  gjakovë: "Gjakovë",
  ferizaj: "Ferizaj",
  uroševac: "Ferizaj",
  urosevac: "Ferizaj",
  mitrovice: "Mitrovicë",
  mitrovica: "Mitrovicë",
  mitrovicë: "Mitrovicë",
  gjilan: "Gjilan",
  gjilani: "Gjilan",
  decan: "Deçan",
  deçan: "Deçan",
  dragash: "Dragash",
  "fushë kosove": "Fushë Kosovë",
  "fushë kosova": "Fushë Kosovë",
  "fushë kosovë": "Fushë Kosovë",
  "fushe kosove": "Fushë Kosovë",
  gllogoc: "Gllogoc",
  gracanice: "Graçanicë",
  graçanicë: "Graçanicë",
  "hani i elezit": "Hani i Elezit",
  istog: "Istog",
  junik: "Junik",
  kacanik: "Kaçanik",
  kaçanik: "Kaçanik",
  kamenice: "Kamenicë",
  kamenicë: "Kamenicë",
  kline: "Klinë",
  klinë: "Klinë",
  kllokot: "Kllokot",
  leposaviq: "Leposaviq",
  lipjan: "Lipjan",
  malisheve: "Malishevë",
  malishevë: "Malishevë",
  mamushe: "Mamushë",
  mamushë: "Mamushë",
  "mitrovice e veriut": "Mitrovicë e Veriut",
  "mitrovica e veriut": "Mitrovicë e Veriut",
  "north mitrovica": "Mitrovicë e Veriut",
  novoberde: "Novobërdë",
  novobërdë: "Novobërdë",
  obiliq: "Obiliq",
  partesh: "Partesh",
  podujeva: "Podujevë",
  podujevë: "Podujevë",
  rahovec: "Rahovec",
  ranillug: "Ranillug",
  skenderaj: "Skenderaj",
  shtime: "Shtime",
  shterpce: "Shtërpcë",
  shtërpcë: "Shtërpcë",
  suhareke: "Suharekë",
  suharekë: "Suharekë",
  viti: "Viti",
  vushtrri: "Vushtrri",
  "zubin potok": "Zubin Potok",
  zvecan: "Zveçan",
  zveçan: "Zveçan",
};

const VARIANTS_BY_CITY = new Map<KosovoCity, Set<string>>();

function registerVariant(canonical: KosovoCity, variant: string) {
  let set = VARIANTS_BY_CITY.get(canonical);
  if (!set) {
    set = new Set();
    VARIANTS_BY_CITY.set(canonical, set);
  }
  set.add(variant);
}

for (const city of KOSOVO_CITIES) {
  registerVariant(city, city);
}
for (const [alias, canonical] of Object.entries(CITY_ALIASES)) {
  registerVariant(canonical, alias);
  registerVariant(canonical, canonical);
}

export function resolveKosovoCity(raw: string | undefined | null): KosovoCity | undefined {
  if (!raw?.trim()) return undefined;
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (isKosovoCity(trimmed)) return trimmed;
  const fromAlias = CITY_ALIASES[fold(trimmed)];
  if (fromAlias) return fromAlias;
  return undefined;
}

export function cityFilterVariants(filterCity: string): string[] {
  const canonical = resolveKosovoCity(filterCity);
  if (canonical) {
    return [...(VARIANTS_BY_CITY.get(canonical) ?? new Set([canonical]))];
  }
  return [filterCity.trim()];
}

/** SQL: property.city matches a Kosovo municipality filter (handles legacy spellings). */
export function sqlCityMatches(cityColumn: AnyColumn, filterCity: string): SQL {
  const variants = cityFilterVariants(filterCity);
  const clauses = variants.map((v) => ilike(cityColumn, v));
  if (clauses.length === 1) return clauses[0]!;
  return or(...clauses)!;
}

export function detectCityInText(text: string): KosovoCity | undefined {
  const folded = fold(text);
  for (const [alias, city] of Object.entries(CITY_ALIASES)) {
    if (folded.includes(alias)) return city;
  }
  for (const city of KOSOVO_CITIES) {
    if (folded.includes(fold(city))) return city;
  }
  return undefined;
}

export function normalizeCityToken(raw: string | undefined | null): string | undefined {
  if (!raw?.trim()) return undefined;
  return resolveKosovoCity(raw) ?? raw.trim().replace(/\s+/g, " ");
}
