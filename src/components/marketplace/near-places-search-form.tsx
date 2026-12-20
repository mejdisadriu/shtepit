"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { KOSOVO_CITIES_POPULAR, resolveKosovoCity, type KosovoCity } from "@/lib/geo/kosovo-cities";
import { KOSOVO_POIS, type PoiCategory } from "@/lib/geo/kosovo-poi";
import { marketplaceQueryString } from "@/lib/validation/marketplace";

const CATEGORIES: { value: PoiCategory | ""; label: string }[] = [
  { value: "", label: "Any category" },
  { value: "university", label: "University" },
  { value: "hospital", label: "Hospital" },
  { value: "shopping", label: "Shopping" },
  { value: "supermarket", label: "Supermarket" },
  { value: "transport", label: "Public transport" },
  { value: "park", label: "Park" },
  { value: "airport", label: "Airport" },
];

export function NearPlacesSearchForm() {
  const router = useRouter();
  const [city, setCity] = useState<KosovoCity>("Prishtinë");
  const [category, setCategory] = useState<PoiCategory | "">("");
  const [radiusKm, setRadiusKm] = useState(2);
  const [poiId, setPoiId] = useState("");

  const pois = KOSOVO_POIS.filter((p) => {
    if (p.city !== city) return false;
    if (category && p.category !== category) return false;
    return true;
  });

  return (
    <form
      className="mx-auto max-w-md space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const poi = pois.find((p) => p.id === poiId) ?? pois[0];
        if (!poi) return;
        const qs = marketplaceQueryString({
          q: "",
          city,
          sort: "newest",
          dir: "desc",
          page: 1,
          pageSize: 12,
          view: "map",
          centerLat: poi.lat,
          centerLng: poi.lng,
          radiusKm,
          luxury: undefined,
        });
        router.push(`/${qs}#listings`);
      }}
    >
      <label className="block text-[13px]">
        <span className="font-medium">City</span>
        <select
          className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3"
          value={city}
          onChange={(e) => {
            const resolved = resolveKosovoCity(e.target.value);
            if (resolved) setCity(resolved);
            setPoiId("");
          }}
        >
          {KOSOVO_CITIES_POPULAR.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-[13px]">
        <span className="font-medium">Category</span>
        <select
          className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value as PoiCategory | "");
            setPoiId("");
          }}
        >
          {CATEGORIES.map((c) => (
            <option key={c.label} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-[13px]">
        <span className="font-medium">Place</span>
        <select
          className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3"
          value={poiId || pois[0]?.id || ""}
          onChange={(e) => setPoiId(e.target.value)}
          required
        >
          {pois.length === 0 ? (
            <option value="">No reference points for this filter</option>
          ) : (
            pois.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))
          )}
        </select>
      </label>
      <label className="block text-[13px]">
        <span className="font-medium">Radius (km)</span>
        <input
          type="number"
          min={0.5}
          max={30}
          step={0.5}
          className="mt-1 h-10 w-full rounded-md border border-border px-3"
          value={radiusKm}
          onChange={(e) => setRadiusKm(Number(e.target.value))}
        />
      </label>
      <Button type="submit" disabled={pois.length === 0}>
        Search on map
      </Button>
    </form>
  );
}