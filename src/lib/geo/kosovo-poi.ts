/**
 * Curated reference points for "search near" (coordinates from public map data).
 * Not an exhaustive POI database.
 */

export type PoiCategory =
  | "university"
  | "hospital"
  | "school"
  | "shopping"
  | "supermarket"
  | "transport"
  | "park"
  | "airport";

export type KosovoPoi = {
  id: string;
  category: PoiCategory;
  name: string;
  city: string;
  lat: number;
  lng: number;
};

export const KOSOVO_POIS: KosovoPoi[] = [
  {
    id: "ubl",
    category: "university",
    name: "University of Prishtina",
    city: "Prishtinë",
    lat: 42.6569,
    lng: 21.1642,
  },
  {
    id: "upz",
    category: "university",
    name: "University of Prizren",
    city: "Prizren",
    lat: 42.2139,
    lng: 20.7397,
  },
  {
    id: "ukl",
    category: "university",
    name: "University of Peja",
    city: "Pejë",
    lat: 42.6594,
    lng: 20.2883,
  },
  {
    id: "ucuk",
    category: "university",
    name: "University Clinical Center of Kosovo",
    city: "Prishtinë",
    lat: 42.6475,
    lng: 21.1658,
  },
  {
    id: "prizren-hosp",
    category: "hospital",
    name: "Regional Hospital Prizren",
    city: "Prizren",
    lat: 42.2175,
    lng: 20.7444,
  },
  {
    id: "prishtina-airport",
    category: "airport",
    name: "Prishtina International Airport",
    city: "Lipjan",
    lat: 42.5728,
    lng: 21.0358,
  },
  {
    id: "gemia-park",
    category: "park",
    name: "Gërmia Park",
    city: "Prishtinë",
    lat: 42.6883,
    lng: 21.2075,
  },
  {
    id: "interex-pr",
    category: "supermarket",
    name: "Interex (Dardania)",
    city: "Prishtinë",
    lat: 42.6489,
    lng: 21.1722,
  },
  {
    id: "alibali-transport",
    category: "transport",
    name: "Prishtina Bus Terminal",
    city: "Prishtinë",
    lat: 42.6506,
    lng: 21.1594,
  },
];

export function poisForCity(city: string, category?: PoiCategory): KosovoPoi[] {
  const key = city.trim().toLowerCase();
  return KOSOVO_POIS.filter((p) => {
    if (p.city.trim().toLowerCase() !== key) return false;
    if (category && p.category !== category) return false;
    return true;
  });
}