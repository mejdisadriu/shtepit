import {
  marketplaceListQuerySchema,
  marketplaceQueryString,
  type MarketplaceListQuery,
} from "@/lib/validation/marketplace";
import { encodeDrawAreaParam, type GeoPoint } from "@/lib/marketplace/draw-area-polygon";
import { marketplaceBrowseHref } from "@/lib/routing/site-paths";

/** One-shot flag: open map view with circle draw mode active (stripped after mount). */
export const MARKETPLACE_MAP_DRAW_PARAM = "mapDraw";
export const MARKETPLACE_MAP_POLYGON_DRAW_PARAM = "mapDrawPoly";

export function mergeHeroFormIntoListQuery(
  base: MarketplaceListQuery,
  form: HTMLFormElement | FormData,
): MarketplaceListQuery {
  const fd = form instanceof FormData ? form : new FormData(form);
  const qRaw = fd.get("q");
  const minRaw = fd.get("minPrice");
  const maxRaw = fd.get("maxPrice");
  const typeRaw = fd.get("propertyType");

  return marketplaceListQuerySchema.parse({
    ...base,
    q: qRaw != null ? String(qRaw) : base.q,
    minPrice: minRaw != null && String(minRaw) !== "" ? minRaw : undefined,
    maxPrice: maxRaw != null && String(maxRaw) !== "" ? maxRaw : undefined,
    propertyType: typeRaw != null && String(typeRaw) !== "" ? typeRaw : undefined,
    page: 1,
    centerLat: undefined,
    centerLng: undefined,
    radiusKm: undefined,
    drawArea: undefined,
  });
}

export function marketplaceDrawAreaBrowseHref(
  query: MarketplaceListQuery,
  polygon: GeoPoint[],
  options?: { view?: MarketplaceListQuery["view"] },
): string {
  return marketplaceBrowseHref(
    {
      ...query,
      view: options?.view ?? query.view ?? "grid",
      page: 1,
      centerLat: undefined,
      centerLng: undefined,
      radiusKm: undefined,
      drawArea: encodeDrawAreaParam(polygon),
    },
    {},
  );
}

export function marketplaceMapDrawBrowseHref(query: MarketplaceListQuery): string {
  const qs = marketplaceQueryString({
    ...query,
    view: "map",
    page: 1,
    centerLat: undefined,
    centerLng: undefined,
    radiusKm: undefined,
    drawArea: undefined,
  });
  const params = new URLSearchParams(qs.startsWith("?") ? qs.slice(1) : qs);
  params.set(MARKETPLACE_MAP_DRAW_PARAM, "1");
  return `/?${params.toString()}#listings`;
}
