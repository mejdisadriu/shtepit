import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  type SQL,
} from "drizzle-orm";

import { propertyDocuments, propertyMedia, properties, storageObjects, users } from "@/lib/db/schema";
import { alias } from "drizzle-orm/pg-core";
import { withOrgContext } from "@/lib/db/tenant";
import { sqlCityMatches } from "@/lib/geo/kosovo-cities";
import type { PropertyStatus, TransactionType } from "@/lib/properties/domain";
import type { PropertyListQuery } from "@/lib/validation/properties";
import { publicUrlForObject } from "@/lib/media/service";
import { GUEST_LISTINGS_ORG_ID } from "@/lib/properties/guest-listings-config";

export type ListPropertiesOptions = {
  /** When querying the private-seller pool org, restrict rows to this user. */
  scopedToUserId?: string;
};

export type PropertySummary = {
  id: string;
  title: string;
  status: PropertyStatus;
  transactionType: TransactionType;
  price: string | null;
  currency: string;
  city: string | null;
  neighborhood: string | null;
  propertyType: string | null;
  bedrooms: number | null;
  sizeSqm: string | null;
  listingAgentName: string | null;
  listingAgentId: string | null;
  createdById: string | null;
  updatedAt: Date;
  coverUrl: string | null;
};

export type PaginatedProperties = {
  items: PropertySummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function sortColumn(sort: PropertyListQuery["sort"]) {
  switch (sort) {
    case "created_at":
      return properties.createdAt;
    case "price":
      return properties.price;
    case "title":
      return properties.title;
    default:
      return properties.updatedAt;
  }
}

function buildWhere(query: PropertyListQuery): SQL | undefined {
  const parts: SQL[] = [];

  if (query.status) parts.push(eq(properties.status, query.status));
  if (query.transactionType) parts.push(eq(properties.transactionType, query.transactionType));
  if (query.propertyType) parts.push(eq(properties.propertyType, query.propertyType));
  if (query.city) parts.push(sqlCityMatches(properties.city, query.city));
  if (query.minPrice !== undefined) parts.push(gte(properties.price, String(query.minPrice)));
  if (query.maxPrice !== undefined) parts.push(lte(properties.price, String(query.maxPrice)));

  if (query.q) {
    const term = `%${query.q.replace(/%/g, "")}%`;
    parts.push(
      or(
        ilike(properties.title, term),
        ilike(properties.addressLine1, term),
        ilike(properties.city, term),
        ilike(properties.neighborhood, term),
      )!,
    );
  }

  return parts.length > 0 ? and(...parts) : undefined;
}

export async function listProperties(
  organizationId: string,
  query: PropertyListQuery,
  options?: ListPropertiesOptions,
): Promise<PaginatedProperties> {
  const isGuestPool = organizationId === GUEST_LISTINGS_ORG_ID;
  if (isGuestPool && !options?.scopedToUserId) {
    return {
      items: [],
      total: 0,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: 1,
    };
  }

  const scopeFilter =
    isGuestPool && options?.scopedToUserId
      ? eq(properties.createdById, options.scopedToUserId)
      : undefined;

  const filterWhere = buildWhere(query);
  const where =
    scopeFilter && filterWhere
      ? and(filterWhere, scopeFilter)
      : scopeFilter ?? filterWhere;
  const orderCol = sortColumn(query.sort);
  const orderFn = query.dir === "asc" ? asc : desc;
  const offset = (query.page - 1) * query.pageSize;

  return withOrgContext(organizationId, async (tx) => {
    const [countRow] = await tx.select({ value: count() }).from(properties).where(where);

    const rows = await tx
      .select({
        id: properties.id,
        title: properties.title,
        status: properties.status,
        transactionType: properties.transactionType,
        price: properties.price,
        currency: properties.currency,
        city: properties.city,
        neighborhood: properties.neighborhood,
        propertyType: properties.propertyType,
        bedrooms: properties.bedrooms,
        sizeSqm: properties.sizeSqm,
        listingAgentName: users.name,
        listingAgentId: properties.listingAgentId,
        createdById: properties.createdById,
        updatedAt: properties.updatedAt,
      })
      .from(properties)
      .leftJoin(users, eq(properties.listingAgentId, users.id))
      .where(where)
      .orderBy(orderFn(orderCol))
      .limit(query.pageSize)
      .offset(offset);

    const items: PropertySummary[] = [];
    for (const row of rows) {
      const [cover] = await tx
        .select({ objectId: propertyMedia.storageObjectId })
        .from(propertyMedia)
        .where(
          and(
            eq(propertyMedia.propertyId, row.id),
            eq(propertyMedia.isCover, true),
          ),
        )
        .limit(1);

      let coverUrl: string | null = null;
      if (cover) {
        coverUrl = publicUrlForObject(organizationId, cover.objectId);
      } else {
        const [first] = await tx
          .select({ objectId: propertyMedia.storageObjectId })
          .from(propertyMedia)
          .where(eq(propertyMedia.propertyId, row.id))
          .orderBy(asc(propertyMedia.sortOrder))
          .limit(1);
        if (first) coverUrl = publicUrlForObject(organizationId, first.objectId);
      }

      items.push({
        ...row,
        status: row.status as PropertyStatus,
        transactionType: row.transactionType as TransactionType,
        coverUrl,
      });
    }

    const total = countRow?.value ?? 0;
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  });
}

export async function getPropertyById(
  organizationId: string,
  propertyId: string,
  options?: ListPropertiesOptions,
) {
  const creator = alias(users, "property_creator");
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        property: properties,
        listingAgentName: users.name,
        createdByName: creator.name,
      })
      .from(properties)
      .leftJoin(users, eq(properties.listingAgentId, users.id))
      .leftJoin(creator, eq(properties.createdById, creator.id))
      .where(eq(properties.id, propertyId))
      .limit(1);

    if (!row) return null;

    if (organizationId === GUEST_LISTINGS_ORG_ID) {
      if (!options?.scopedToUserId || row.property.createdById !== options.scopedToUserId) {
        return null;
      }
    }

    return { ...row.property, listingAgentName: row.listingAgentName, createdByName: row.createdByName };
  });
}

export async function listPropertyMedia(organizationId: string, propertyId: string) {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        id: propertyMedia.id,
        kind: propertyMedia.kind,
        caption: propertyMedia.caption,
        sortOrder: propertyMedia.sortOrder,
        isCover: propertyMedia.isCover,
        objectId: propertyMedia.storageObjectId,
        mimeType: storageObjects.mimeType,
        filename: storageObjects.originalFilename,
      })
      .from(propertyMedia)
      .innerJoin(storageObjects, eq(propertyMedia.storageObjectId, storageObjects.id))
      .where(eq(propertyMedia.propertyId, propertyId))
      .orderBy(asc(propertyMedia.sortOrder));

    return rows.map((r) => ({
      ...r,
      url: publicUrlForObject(organizationId, r.objectId),
    }));
  });
}

export async function listPropertyDocuments(organizationId: string, propertyId: string) {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        id: propertyDocuments.id,
        label: propertyDocuments.label,
        objectId: propertyDocuments.storageObjectId,
        mimeType: storageObjects.mimeType,
        byteSize: storageObjects.byteSize,
        filename: storageObjects.originalFilename,
      })
      .from(propertyDocuments)
      .innerJoin(storageObjects, eq(propertyDocuments.storageObjectId, storageObjects.id))
      .where(eq(propertyDocuments.propertyId, propertyId))
      .orderBy(desc(propertyDocuments.createdAt));

    return rows.map((r) => ({
      ...r,
      url: publicUrlForObject(organizationId, r.objectId),
    }));
  });
}

export async function listPropertyActivities(organizationId: string, propertyId: string) {
  const { propertyActivities } = await import("@/lib/db/schema");
  return withOrgContext(organizationId, async (tx) => {
    return tx
      .select()
      .from(propertyActivities)
      .where(eq(propertyActivities.propertyId, propertyId))
      .orderBy(desc(propertyActivities.occurredAt))
      .limit(50);
  });
}
