import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import {
  organizationMarketplaceSettings,
  organizations,
  properties,
  propertyMedia,
  propertyPromotions,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/client";
import { withMarketplacePublicRead, runInMarketplacePublicRead, type AppTransaction } from "@/lib/db/tenant";
import { resolveKosovoCity, sqlCityMatches } from "@/lib/geo/kosovo-cities";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { mergeMarketplaceFilters, parseMarketplaceQuery } from "@/lib/marketplace/text-search";
import { splitSearchLocationsForQuery } from "@/lib/marketplace/search-locations";
import { EARTH_RADIUS_KM } from "@/lib/marketplace/geo-search";
import {
  parseDrawAreaParam,
  pointInPolygon,
  polygonBoundingBox,
  type GeoPoint,
} from "@/lib/marketplace/draw-area-polygon";

/** Max rows considered when filtering by freehand polygon (bbox prefilter). */
const POLYGON_SEARCH_CANDIDATE_CAP = 3000;

/** Max pins returned on the map view (performance cap). */
export const MARKETPLACE_MAP_PIN_LIMIT = 500;

/** Public-safe listing card — no internal fields. */
export type PublicListingSummary = {
  id: string;
  title: string;
  transactionType: string;
  price: string | null;
  currency: string;
  city: string | null;
  neighborhood: string | null;
  propertyType: string | null;
  bedrooms: number | null;
  bathrooms: string | null;
  sizeSqm: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  agency: {
    name: string | null;
    logo: string | null;
    showName: boolean;
    showLogo: boolean;
  };
  coverImageUrl: string | null;
  /** Second listing photo for card hover peek, when available. */
  peekImageUrl: string | null;
  description: string | null;
  floor: number | null;
  furnished: boolean;
  parking: string | null;
  amenities: string[];
  /** Up to eight gallery URLs (cover first) for list view thumbnails. */
  thumbUrls: string[];
  imageCount: number;
  contactPhone: string | null;
  /** When set on the listing, enables WhatsApp inquiry for this property only. */
  whatsappPhone: string | null;
};

export type PublicListingMapItem = PublicListingSummary & {
  latitude: number;
  longitude: number;
};

export type PublicMapListingsResult = {
  items: PublicListingMapItem[];
  /** Listings matching filters (ignoring map radius). */
  totalMatching: number;
  /** Listings with coordinates matching filters + optional radius. */
  totalOnMap: number;
  /** Matching listings that cannot be shown as pins (missing coordinates). */
  excludedMissingCoords: number;
};

export type PublicListingDetail = PublicListingSummary & {
  addressLine1: string | null;
  addressLine2: string | null;
  updatedAt: Date;
  yearBuilt: number | null;
  country: string;
  latitude: string | null;
  longitude: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  images: { id: string; url: string; caption: string | null; isCover: boolean }[];
};

export type PaginatedPublicListings = {
  items: PublicListingSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type PublicMarketplaceStats = {
  listingCount: number;
  agencyCount: number;
  trustSuffix: "across Kosovo" | "on Shtëpit Marketplace";
};

export type PopularMarketplaceLocation = {
  city: string;
  listingCount: number;
};

export type PublicAgencySummary = {
  slug: string;
  name: string;
  logo: string | null;
  listingCount: number;
  publicContactEmail: string | null;
  publicContactPhone: string | null;
  showAgencyName: boolean;
  showLogo: boolean;
};

type ListingJoinRow = {
  property: typeof properties.$inferSelect;
  org: typeof organizations.$inferSelect;
  settings: typeof organizationMarketplaceSettings.$inferSelect;
};

function marketplaceEnabledJoin() {
  return and(
    eq(organizationMarketplaceSettings.organizationId, properties.organizationId),
    eq(organizationMarketplaceSettings.enabled, true),
  );
}

async function loadPublicListingSummaries(
  tx: AppTransaction,
  rows: ListingJoinRow[],
): Promise<PublicListingSummary[]> {
  if (rows.length === 0) return [];

  const propertyIds = rows.map((r) => r.property.id);
  const mediaRows = await tx
    .select({
      propertyId: propertyMedia.propertyId,
      id: propertyMedia.id,
      isCover: propertyMedia.isCover,
      sortOrder: propertyMedia.sortOrder,
    })
    .from(propertyMedia)
    .where(inArray(propertyMedia.propertyId, propertyIds));

  const grouped = new Map<string, typeof mediaRows>();
  for (const media of mediaRows) {
    const list = grouped.get(media.propertyId) ?? [];
    list.push(media);
    grouped.set(media.propertyId, list);
  }

  const mediaByProperty = new Map<string, string[]>();
  const countByProperty = new Map<string, number>();
  for (const [propertyId, list] of grouped) {
    list.sort((a, b) => {
      if (a.isCover !== b.isCover) return a.isCover ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
    countByProperty.set(propertyId, list.length);
    mediaByProperty.set(
      propertyId,
      list.slice(0, 8).map((m) => `/api/marketplace/media/${propertyId}/${m.id}`),
    );
  }

  return rows.map((row) => {
    const thumbUrls = mediaByProperty.get(row.property.id) ?? [];
    const coverUrl = thumbUrls[0] ?? null;
    const peekUrl = thumbUrls[1] ?? null;
    const imageCount = countByProperty.get(row.property.id) ?? 0;

    return {
      id: row.property.id,
      title: row.property.title,
      transactionType: row.property.transactionType,
      price: row.property.price,
      currency: row.property.currency,
      city: row.property.city,
      neighborhood: row.property.neighborhood,
      propertyType: row.property.propertyType,
      bedrooms: row.property.bedrooms,
      bathrooms: row.property.bathrooms,
      sizeSqm: row.property.sizeSqm,
      publishedAt: row.property.publishedAt,
      createdAt: row.property.createdAt,
      description: row.property.description,
      floor: row.property.floor,
      furnished: row.property.furnished,
      parking: row.property.parking,
      amenities: row.property.amenities,
      agency: {
        name: row.settings.showAgencyName ? row.org.name : null,
        logo: row.settings.showLogo ? row.org.logo : null,
        showName: row.settings.showAgencyName,
        showLogo: row.settings.showLogo,
      },
      coverImageUrl: coverUrl,
      peekImageUrl: peekUrl,
      thumbUrls,
      imageCount,
      contactPhone: row.settings.publicContactPhone,
      whatsappPhone: row.property.marketplaceWhatsappPhone,
    };
  });
}

export async function getPublicMarketplaceStats(dbOverride?: Database): Promise<PublicMarketplaceStats> {
  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const [listingRow] = await tx
      .select({ value: count() })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin());

    const [agencyRow] = await tx
      .select({ value: count(sql`distinct ${properties.organizationId}`) })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin());

    const countryRows = await tx
      .select({ country: properties.country })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin());

    const countries = new Set(
      countryRows.map((r) => r.country?.trim()).filter((c): c is string => Boolean(c)),
    );
    const trustSuffix =
      countries.size === 1 && countries.has("Kosovo")
        ? "across Kosovo"
        : "on Shtëpit Marketplace";

    return {
      listingCount: Number(listingRow?.value ?? 0),
      agencyCount: Number(agencyRow?.value ?? 0),
      trustSuffix,
    };
  });
}

export async function getPopularMarketplaceLocations(options?: {
  limit?: number;
  minCities?: number;
  dbOverride?: Database;
}): Promise<PopularMarketplaceLocation[] | null> {
  const limit = options?.limit ?? 8;
  const minCities = options?.minCities ?? 3;
  const run = options?.dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(options.dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const rows = await tx
      .select({
        city: properties.city,
        listingCount: count(),
      })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(and(isNotNull(properties.city), ne(properties.city, "")))
      .groupBy(properties.city)
      .orderBy(desc(count()))
      .limit(limit);

    const locations = rows
      .map((r) => ({
        city: r.city!.trim(),
        listingCount: Number(r.listingCount),
      }))
      .filter((r) => r.city.length > 0);

    const distinctCount = locations.length;
    if (distinctCount < minCities) return null;
    return locations;
  });
}

export async function getFeaturedPublicListings(
  limit = 4,
  dbOverride?: Database,
): Promise<PublicListingSummary[]> {
  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const promotedIds = await tx
      .select({ propertyId: propertyPromotions.propertyId })
      .from(propertyPromotions)
      .where(
        and(
          eq(propertyPromotions.active, true),
          eq(propertyPromotions.tier, "homepage_featured"),
          sql`${propertyPromotions.expiresAt} > now()`,
        ),
      )
      .orderBy(desc(propertyPromotions.startsAt))
      .limit(limit);

    const idList = promotedIds.map((r) => r.propertyId);
    if (idList.length > 0) {
      const promotedRows = await tx
        .select({
          property: properties,
          org: organizations,
          settings: organizationMarketplaceSettings,
        })
        .from(properties)
        .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
        .innerJoin(organizations, eq(organizations.id, properties.organizationId))
        .where(inArray(properties.id, idList));

      const summaries = await loadPublicListingSummaries(tx, promotedRows);
      const ordered = idList
        .map((id) => summaries.find((s) => s.id === id))
        .filter(Boolean) as PublicListingSummary[];
      if (ordered.length >= limit) return ordered.slice(0, limit);
    }

    const rows = await tx
      .select({
        property: properties,
        org: organizations,
        settings: organizationMarketplaceSettings,
      })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .innerJoin(organizations, eq(organizations.id, properties.organizationId))
      .where(isNotNull(properties.price))
      .orderBy(desc(properties.price), desc(properties.publishedAt))
      .limit(Math.min(limit * 4, 24));

    const summaries = await loadPublicListingSummaries(tx, rows);
    return summaries.filter((s) => s.coverImageUrl).slice(0, limit);
  });
}

export async function getLatestPublicListings(
  limit = 6,
  dbOverride?: Database,
): Promise<PublicListingSummary[]> {
  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const rows = await tx
      .select({
        property: properties,
        org: organizations,
        settings: organizationMarketplaceSettings,
      })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .innerJoin(organizations, eq(organizations.id, properties.organizationId))
      .orderBy(desc(properties.publishedAt), desc(properties.createdAt))
      .limit(limit);

    return loadPublicListingSummaries(tx, rows);
  });
}

function geoBboxFilter(bbox: ReturnType<typeof polygonBoundingBox>): SQL {
  return sql`(
    ${properties.latitude} IS NOT NULL
    AND ${properties.longitude} IS NOT NULL
    AND ${properties.latitude}::double precision >= ${bbox.minLat}
    AND ${properties.latitude}::double precision <= ${bbox.maxLat}
    AND ${properties.longitude}::double precision >= ${bbox.minLng}
    AND ${properties.longitude}::double precision <= ${bbox.maxLng}
  )`;
}

function geoRadiusFilter(centerLat: number, centerLng: number, radiusKm: number): SQL {
  return sql`(
    ${properties.latitude} IS NOT NULL
    AND ${properties.longitude} IS NOT NULL
    AND (
      ${EARTH_RADIUS_KM} * acos(
        LEAST(
          1.0,
          GREATEST(
            -1.0,
            cos(radians(${centerLat})) * cos(radians(${properties.latitude}::double precision))
            * cos(
              radians(${properties.longitude}::double precision) - radians(${centerLng})
            )
            + sin(radians(${centerLat})) * sin(radians(${properties.latitude}::double precision))
          )
        )
      )
    ) <= ${radiusKm}
  )`;
}

function buildFilters(
  query: MarketplaceListQuery,
  options?: { includeGeo?: boolean },
): SQL | undefined {
  const includeGeo = options?.includeGeo !== false;
  const parsed = mergeMarketplaceFilters(
    {
      transactionType: query.transactionType,
      propertyType: query.propertyType,
      city: query.city,
      neighborhood: query.neighborhood,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      bedroomsMin: query.bedroomsMin,
      bathroomsMin: query.bathroomsMin,
    },
    parseMarketplaceQuery(query.q),
  );

  const parts: SQL[] = [];

  if (parsed.transactionType) {
    parts.push(eq(properties.transactionType, parsed.transactionType));
  }
  if (parsed.propertyType) {
    parts.push(eq(properties.propertyType, parsed.propertyType));
  }
  if (parsed.city) {
    parts.push(sqlCityMatches(properties.city, parsed.city));
  }
  if (parsed.neighborhood && parsed.neighborhood !== parsed.city) {
    parts.push(ilike(properties.neighborhood, `%${parsed.neighborhood}%`));
  }
  if (parsed.minPrice !== undefined) {
    parts.push(gte(properties.price, String(parsed.minPrice)));
  }
  if (parsed.maxPrice !== undefined) {
    parts.push(lte(properties.price, String(parsed.maxPrice)));
  }
  if (parsed.bedroomsMin !== undefined) {
    parts.push(gte(properties.bedrooms, parsed.bedroomsMin));
  }
  if (parsed.bathroomsMin !== undefined) {
    parts.push(gte(properties.bathrooms, String(parsed.bathroomsMin)));
  }
  if (query.minSizeSqm !== undefined) {
    parts.push(gte(properties.sizeSqm, String(query.minSizeSqm)));
  }
  if (query.maxSizeSqm !== undefined) {
    parts.push(lte(properties.sizeSqm, String(query.maxSizeSqm)));
  }
  if (query.furnished === true) {
    parts.push(eq(properties.furnished, true));
  } else if (query.furnished === false) {
    parts.push(eq(properties.furnished, false));
  }
  if (query.amenities?.length) {
    for (const amenity of query.amenities) {
      parts.push(sql`${amenity} = ANY(${properties.amenities})`);
    }
  }
  if (query.agencySlug?.trim()) {
    const slug = query.agencySlug.trim();
    parts.push(
      sql`${properties.organizationId} IN (SELECT ${organizations.id} FROM ${organizations} WHERE ${organizations.slug} = ${slug})`,
    );
  }

  if (query.listingVisibility) {
    parts.push(eq(properties.listingVisibility, query.listingVisibility));
  } else {
    parts.push(eq(properties.listingVisibility, "public"));
  }

  if (query.luxury) {
    parts.push(eq(properties.isLuxury, true));
  }

  if (query.q.trim()) {
    const locationSegments = splitSearchLocationsForQuery(query.q);
    const textMatch = (segment: string) => {
      const term = `%${segment.replace(/%/g, "")}%`;
      return or(
        ilike(properties.title, term),
        ilike(properties.description, term),
        ilike(properties.city, term),
        ilike(properties.neighborhood, term),
      )!;
    };

    if (locationSegments.length > 1) {
      parts.push(or(...locationSegments.map(textMatch))!);
    } else if (parsed.tokens.length > 0) {
      parts.push(textMatch(locationSegments[0]!));
    }
  }

  if (
    includeGeo &&
    query.centerLat !== undefined &&
    query.centerLng !== undefined &&
    query.radiusKm !== undefined
  ) {
    parts.push(geoRadiusFilter(query.centerLat, query.centerLng, query.radiusKm));
  }

  if (includeGeo && query.drawArea?.trim()) {
    const polygon = parseDrawAreaParam(query.drawArea);
    if (polygon) {
      parts.push(geoBboxFilter(polygonBoundingBox(polygon)));
    }
  }

  if (parts.length === 0) return undefined;
  return and(...parts);
}

function sortClause(query: MarketplaceListQuery) {
  const dir = query.dir === "asc" ? asc : desc;
  const promotionBoost = sql`(case when ${properties.promotedUntil} is not null and ${properties.promotedUntil} > now() then 1 else 0 end) desc`;
  const pricePerSqm = sql`(${properties.price}::numeric / NULLIF(${properties.sizeSqm}::numeric, 0))`;
  switch (query.sort) {
    case "price":
      return [promotionBoost, dir(properties.price), desc(properties.publishedAt)];
    case "pricePerSqm":
      return [promotionBoost, dir(pricePerSqm), desc(properties.publishedAt)];
    case "newest":
      return [promotionBoost, desc(properties.publishedAt), desc(properties.createdAt)];
    default:
      return [promotionBoost, desc(properties.publishedAt), desc(properties.updatedAt)];
  }
}

export async function searchPublicListings(
  query: MarketplaceListQuery,
  dbOverride?: Database,
): Promise<PaginatedPublicListings> {
  const polygon = parseDrawAreaParam(query.drawArea);
  if (polygon) {
    return searchPublicListingsInPolygon(query, polygon, dbOverride);
  }

  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const filters = buildFilters(query, { includeGeo: false });
    const where = filters ? and(filters) : undefined;

    const [countRow] = await tx
      .select({ value: count() })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(where);

    const total = Number(countRow?.value ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
    const page = Math.min(query.page, totalPages);
    const offset = (page - 1) * query.pageSize;

    const rows = await tx
      .select({
        property: properties,
        org: organizations,
        settings: organizationMarketplaceSettings,
      })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .innerJoin(organizations, eq(organizations.id, properties.organizationId))
      .where(where)
      .orderBy(...sortClause(query))
      .limit(query.pageSize)
      .offset(offset);

    const items = await loadPublicListingSummaries(tx, rows);

    return { items, total, page, pageSize: query.pageSize, totalPages };
  });
}

async function searchPublicListingsInPolygon(
  query: MarketplaceListQuery,
  polygon: GeoPoint[],
  dbOverride?: Database,
): Promise<PaginatedPublicListings> {
  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const filters = buildFilters(query, { includeGeo: true });
    const where = filters ? and(filters) : undefined;

    const rows = await tx
      .select({
        property: properties,
        org: organizations,
        settings: organizationMarketplaceSettings,
      })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .innerJoin(organizations, eq(organizations.id, properties.organizationId))
      .where(where)
      .orderBy(...sortClause(query))
      .limit(POLYGON_SEARCH_CANDIDATE_CAP);

    const matchingRows = rows.filter((row) => {
      const lat = row.property.latitude != null ? Number(row.property.latitude) : NaN;
      const lng = row.property.longitude != null ? Number(row.property.longitude) : NaN;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
      return pointInPolygon(lat, lng, polygon);
    });

    const total = matchingRows.length;
    const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
    const page = Math.min(query.page, totalPages);
    const offset = (page - 1) * query.pageSize;
    const pageRows = matchingRows.slice(offset, offset + query.pageSize);
    const items = await loadPublicListingSummaries(tx, pageRows);

    return { items, total, page, pageSize: query.pageSize, totalPages };
  });
}

function rowToMapItem(
  summary: PublicListingSummary,
  row: ListingJoinRow,
): PublicListingMapItem | null {
  const lat = row.property.latitude != null ? Number(row.property.latitude) : NaN;
  const lng = row.property.longitude != null ? Number(row.property.longitude) : NaN;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { ...summary, latitude: lat, longitude: lng };
}

export async function searchPublicListingsForMap(
  query: MarketplaceListQuery,
  dbOverride?: Database,
): Promise<PublicMapListingsResult> {
  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const baseFilters = buildFilters(query, { includeGeo: false });
    const mapFilters = buildFilters(query, { includeGeo: true });
    const baseWhere = baseFilters ? and(baseFilters) : undefined;
    const mapWhere = mapFilters ? and(mapFilters) : undefined;

    const [totalMatchingRow] = await tx
      .select({ value: count() })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(baseWhere);

    const [withCoordsRow] = await tx
      .select({ value: count() })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(
        baseWhere
          ? and(baseWhere, isNotNull(properties.latitude), isNotNull(properties.longitude))
          : and(isNotNull(properties.latitude), isNotNull(properties.longitude)),
      );

    const [totalOnMapRow] = await tx
      .select({ value: count() })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .where(
        mapWhere
          ? and(mapWhere, isNotNull(properties.latitude), isNotNull(properties.longitude))
          : and(isNotNull(properties.latitude), isNotNull(properties.longitude)),
      );

    const totalMatching = Number(totalMatchingRow?.value ?? 0);
    const withCoords = Number(withCoordsRow?.value ?? 0);
    const excludedMissingCoords = Math.max(0, totalMatching - withCoords);

    const polygon = parseDrawAreaParam(query.drawArea);

    const rows = await tx
      .select({
        property: properties,
        org: organizations,
        settings: organizationMarketplaceSettings,
      })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .innerJoin(organizations, eq(organizations.id, properties.organizationId))
      .where(
        mapWhere
          ? and(mapWhere, isNotNull(properties.latitude), isNotNull(properties.longitude))
          : and(isNotNull(properties.latitude), isNotNull(properties.longitude)),
      )
      .orderBy(...sortClause(query))
      .limit(polygon ? POLYGON_SEARCH_CANDIDATE_CAP : MARKETPLACE_MAP_PIN_LIMIT);

    const summaries = await loadPublicListingSummaries(tx, rows);
    const items: PublicListingMapItem[] = [];
    let polygonMatchCount = 0;
    for (let i = 0; i < summaries.length; i += 1) {
      const row = rows[i];
      if (!row) continue;
      const item = rowToMapItem(summaries[i]!, row);
      if (!item) continue;
      if (polygon && !pointInPolygon(item.latitude, item.longitude, polygon)) continue;
      polygonMatchCount += 1;
      if (items.length < MARKETPLACE_MAP_PIN_LIMIT) {
        items.push(item);
      }
    }

    const totalOnMap = polygon ? polygonMatchCount : Number(totalOnMapRow?.value ?? 0);

    return { items, totalMatching, totalOnMap, excludedMissingCoords };
  });
}

export async function getSimilarPublicListings(
  propertyId: string,
  limit = 6,
  dbOverride?: Database,
): Promise<PublicListingSummary[]> {
  const source = await getPublicListingById(propertyId, dbOverride);
  if (!source) return [];

  const price = source.price != null ? Number(source.price) : null;
  const minPrice =
    price != null && Number.isFinite(price) ? Math.round(price * 0.7) : undefined;
  const maxPrice =
    price != null && Number.isFinite(price) ? Math.round(price * 1.3) : undefined;

  const query: MarketplaceListQuery = {
    q: "",
    sort: "relevance",
    dir: "desc",
    page: 1,
    pageSize: limit + 4,
    view: "grid",
    luxury: undefined,
    city: source.city ? resolveKosovoCity(source.city) ?? undefined : undefined,
    propertyType: (source.propertyType as MarketplaceListQuery["propertyType"]) ?? undefined,
    transactionType:
      (source.transactionType as MarketplaceListQuery["transactionType"]) ?? undefined,
    minPrice,
    maxPrice,
  };

  const result = await searchPublicListings(query, dbOverride);
  return result.items.filter((item) => item.id !== propertyId).slice(0, limit);
}

export async function listPublicAgencies(options?: {
  limit?: number;
  dbOverride?: Database;
}): Promise<PublicAgencySummary[]> {
  const limit = options?.limit ?? 24;
  const run = options?.dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(options.dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const rows = await tx
      .select({
        slug: organizations.slug,
        name: organizations.name,
        logo: organizations.logo,
        listingCount: count(),
        publicContactEmail: organizationMarketplaceSettings.publicContactEmail,
        publicContactPhone: organizationMarketplaceSettings.publicContactPhone,
        showAgencyName: organizationMarketplaceSettings.showAgencyName,
        showLogo: organizationMarketplaceSettings.showLogo,
      })
      .from(organizations)
      .innerJoin(
        organizationMarketplaceSettings,
        eq(organizationMarketplaceSettings.organizationId, organizations.id),
      )
      .innerJoin(properties, eq(properties.organizationId, organizations.id))
      .where(eq(organizationMarketplaceSettings.enabled, true))
      .groupBy(
        organizations.slug,
        organizations.name,
        organizations.logo,
        organizationMarketplaceSettings.publicContactEmail,
        organizationMarketplaceSettings.publicContactPhone,
        organizationMarketplaceSettings.showAgencyName,
        organizationMarketplaceSettings.showLogo,
      )
      .orderBy(desc(count()))
      .limit(limit);

    return rows.map((row) => ({
      slug: row.slug,
      name: row.name,
      logo: row.logo,
      listingCount: Number(row.listingCount),
      publicContactEmail: row.publicContactEmail,
      publicContactPhone: row.publicContactPhone,
      showAgencyName: row.showAgencyName,
      showLogo: row.showLogo,
    }));
  });
}

export async function getPublicAgencyBySlug(
  slug: string,
  dbOverride?: Database,
): Promise<PublicAgencySummary | null> {
  const agencies = await listPublicAgencies({ limit: 200, dbOverride });
  return agencies.find((a) => a.slug === slug) ?? null;
}

export async function getPublicListingSummariesByIds(
  propertyIds: string[],
  dbOverride?: Database,
): Promise<PublicListingSummary[]> {
  const unique = [...new Set(propertyIds)].slice(0, 48);
  if (unique.length === 0) return [];

  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const rows = await tx
      .select({
        property: properties,
        org: organizations,
        settings: organizationMarketplaceSettings,
      })
      .from(properties)
      .innerJoin(organizationMarketplaceSettings, marketplaceEnabledJoin())
      .innerJoin(organizations, eq(organizations.id, properties.organizationId))
      .where(inArray(properties.id, unique));

    const items = await loadPublicListingSummaries(tx, rows);
    const byId = new Map(items.map((item) => [item.id, item]));
    return unique.map((id) => byId.get(id)).filter(Boolean) as PublicListingSummary[];
  });
}

export async function getPublicListingById(
  propertyId: string,
  dbOverride?: Database,
): Promise<(PublicListingDetail & { organizationId: string; createdById: string | null }) | null> {
  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const [row] = await tx
      .select({
        property: properties,
        org: organizations,
        settings: organizationMarketplaceSettings,
      })
      .from(properties)
      .innerJoin(
        organizationMarketplaceSettings,
        and(
          eq(organizationMarketplaceSettings.organizationId, properties.organizationId),
          eq(organizationMarketplaceSettings.enabled, true),
        ),
      )
      .innerJoin(organizations, eq(organizations.id, properties.organizationId))
      .where(eq(properties.id, propertyId))
      .limit(1);

    if (!row) return null;

    const media = await tx
      .select({
        id: propertyMedia.id,
        caption: propertyMedia.caption,
        isCover: propertyMedia.isCover,
        sortOrder: propertyMedia.sortOrder,
      })
      .from(propertyMedia)
      .where(
        and(
          eq(propertyMedia.propertyId, propertyId),
          eq(propertyMedia.organizationId, row.property.organizationId),
        ),
      )
      .orderBy(desc(propertyMedia.isCover), asc(propertyMedia.sortOrder));

    return {
      organizationId: row.property.organizationId,
      createdById: row.property.createdById,
      id: row.property.id,
      title: row.property.title,
      transactionType: row.property.transactionType,
      price: row.property.price,
      currency: row.property.currency,
      city: row.property.city,
      neighborhood: row.property.neighborhood,
      propertyType: row.property.propertyType,
      bedrooms: row.property.bedrooms,
      bathrooms: row.property.bathrooms,
      sizeSqm: row.property.sizeSqm,
      publishedAt: row.property.publishedAt,
      createdAt: row.property.createdAt,
      description: row.property.description,
      amenities: row.property.amenities,
      furnished: row.property.furnished,
      parking: row.property.parking,
      floor: row.property.floor,
      yearBuilt: row.property.yearBuilt,
      country: row.property.country,
      latitude: row.property.latitude,
      longitude: row.property.longitude,
      contactEmail: row.property.guestContactEmail ?? row.settings.publicContactEmail,
      contactPhone: row.property.guestContactPhone ?? row.settings.publicContactPhone,
      whatsappPhone: row.property.marketplaceWhatsappPhone,
      agency: {
        name: row.settings.showAgencyName ? row.org.name : null,
        logo: row.settings.showLogo ? row.org.logo : null,
        showName: row.settings.showAgencyName,
        showLogo: row.settings.showLogo,
      },
      coverImageUrl: media[0]
        ? `/api/marketplace/media/${row.property.id}/${media[0].id}`
        : null,
      peekImageUrl:
        media[1] && media[0] && media[1].id !== media[0].id
          ? `/api/marketplace/media/${row.property.id}/${media[1].id}`
          : null,
      images: media.map((m) => ({
        id: m.id,
        url: `/api/marketplace/media/${row.property.id}/${m.id}`,
        caption: m.caption,
        isCover: m.isCover,
      })),
      thumbUrls: media.slice(0, 4).map((m) => `/api/marketplace/media/${row.property.id}/${m.id}`),
      imageCount: media.length,
      addressLine1: row.property.addressLine1,
      addressLine2: row.property.addressLine2,
      updatedAt: row.property.updatedAt,
    };
  });
}

export async function getPublicListingForInquiry(
  propertyId: string,
  dbOverride?: Database,
) {
  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const [row] = await tx
      .select({
        id: properties.id,
        organizationId: properties.organizationId,
        title: properties.title,
        listingAgentId: properties.listingAgentId,
        guestContactEmail: properties.guestContactEmail,
        publicContactEmail: organizationMarketplaceSettings.publicContactEmail,
      })
      .from(properties)
      .leftJoin(
        organizationMarketplaceSettings,
        eq(organizationMarketplaceSettings.organizationId, properties.organizationId),
      )
      .where(eq(properties.id, propertyId))
      .limit(1);
    return row ?? null;
  });
}
