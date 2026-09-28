import type { PopularMarketplaceLocation } from "@/lib/marketplace/queries";

export type PopularAreaCard = PopularMarketplaceLocation & {
  displayCity: string;
  visualKey: keyof typeof POPULAR_AREA_VISUALS;
};

export const POPULAR_AREA_VISUALS = {
  prishtina: {
    label: "Prishtina",
    photo: "/popular-areas/prishtina.jpg",
    gradient:
      "linear-gradient(145deg, rgb(22 78 140 / 0.85) 0%, rgb(8 21 47 / 0.92) 55%, rgb(5 11 28 / 0.95) 100%)",
  },
  peja: {
    label: "Peja",
    photo: "/popular-areas/peja.jpg",
    photoPosition: "center 40%",
    gradient:
      "linear-gradient(145deg, rgb(30 90 120 / 0.82) 0%, rgb(12 32 58 / 0.9) 50%, rgb(5 11 28 / 0.94) 100%)",
  },
  prizren: {
    label: "Prizren",
    photo: "/popular-areas/prizren.jpg",
    photoPosition: "center 55%",
    gradient:
      "linear-gradient(145deg, rgb(80 55 120 / 0.75) 0%, rgb(20 28 64 / 0.9) 55%, rgb(5 11 28 / 0.95) 100%)",
  },
  gjakova: {
    label: "Gjakova",
    photo: "/popular-areas/gjakova.jpg",
    gradient:
      "linear-gradient(145deg, rgb(40 100 90 / 0.78) 0%, rgb(14 36 52 / 0.9) 55%, rgb(5 11 28 / 0.94) 100%)",
  },
} as const;

const CURATED: {
  visualKey: keyof typeof POPULAR_AREA_VISUALS;
  match: string[];
}[] = [
  { visualKey: "prishtina", match: ["prishtina", "prishtine", "pristina"] },
  { visualKey: "peja", match: ["peja", "pec"] },
  { visualKey: "prizren", match: ["prizren"] },
  { visualKey: "gjakova", match: ["gjakova", "gjakove", "đakovica"] },
];

function normalizeCity(city: string): string {
  return city.trim().toLowerCase();
}

function findListingCount(
  locations: PopularMarketplaceLocation[],
  match: string[],
): number {
  const hit = locations.find((loc) => match.includes(normalizeCity(loc.city)));
  return hit?.listingCount ?? 0;
}

/** Curated Kosovo cities for the homepage rail, enriched with live counts when available. */
export function buildFeaturedPopularAreas(
  locations: PopularMarketplaceLocation[],
): PopularAreaCard[] {
  return CURATED.map(({ visualKey, match }) => {
    const displayCity = POPULAR_AREA_VISUALS[visualKey].label;
    const fromApi = locations.find((loc) => match.includes(normalizeCity(loc.city)));
    return {
      city: fromApi?.city ?? displayCity,
      displayCity,
      listingCount: fromApi?.listingCount ?? findListingCount(locations, match),
      visualKey,
    };
  });
}
