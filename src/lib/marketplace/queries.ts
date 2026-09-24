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
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/client";
import { withMarketplacePublicRead, runInMarketplacePublicRead, type AppTransaction } from "@/lib/db/tenant";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { mergeMarketplaceFilters, parseMarketplaceQuery } from "@/lib/marketplace/text-search";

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
  /** Up to four gallery URLs (cover first) for list view thumbnails. */
  thumbUrls: string[];
  imageCount: number;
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
  trustSuffix: "across Kosovo" | "on NEXA Marketplace";
};

export type PopularMarketplaceLocation = {
  city: string;
  listingCount: number;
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
      list.slice(0, 4).map((m) => `/api/marketplace/media/${propertyId}/${m.id}`),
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
        : "on NEXA Marketplace";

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

function buildFilters(query: MarketplaceListQuery): SQL | undefined {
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
    parts.push(
      or(
        ilike(properties.city, `%${parsed.city}%`),
        ilike(properties.neighborhood, `%${parsed.city}%`),
      )!,
    );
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

  if (parsed.tokens.length > 0 && query.q.trim()) {
    const term = `%${query.q.trim().replace(/%/g, "")}%`;
    parts.push(
      or(
        ilike(properties.title, term),
        ilike(properties.description, term),
        ilike(properties.city, term),
        ilike(properties.neighborhood, term),
      )!,
    );
  }

  if (parts.length === 0) return undefined;
  return and(...parts);
}

function sortClause(query: MarketplaceListQuery) {
  const dir = query.dir === "asc" ? asc : desc;
  switch (query.sort) {
    case "price":
      return [dir(properties.price), desc(properties.publishedAt)];
    case "newest":
      return [desc(properties.publishedAt), desc(properties.createdAt)];
    default:
      return [desc(properties.publishedAt), desc(properties.updatedAt)];
  }
}

export async function searchPublicListings(
  query: MarketplaceListQuery,
  dbOverride?: Database,
): Promise<PaginatedPublicListings> {
  const run = dbOverride
    ? <T,>(fn: (tx: AppTransaction) => Promise<T>) =>
        runInMarketplacePublicRead(dbOverride as never, fn)
    : withMarketplacePublicRead;

  return run(async (tx) => {
    const filters = buildFilters(query);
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

export async function getPublicListingById(
  propertyId: string,
  dbOverride?: Database,
): Promise<(PublicListingDetail & { organizationId: string }) | null> {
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
      contactEmail: row.settings.publicContactEmail,
      contactPhone: row.settings.publicContactPhone,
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
      })
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1);
    return row ?? null;
  });
}
