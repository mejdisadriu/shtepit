import { propertyListQuerySchema, type PropertyListQuery } from "@/lib/validation/properties";

export function parsePropertyListQuery(
  searchParams: Record<string, string | string[] | undefined>,
): PropertyListQuery {
  const get = (key: string) => {
    const v = searchParams[key];
    return Array.isArray(v) ? v[0] : v;
  };

  return propertyListQuerySchema.parse({
    q: get("q"),
    status: get("status"),
    transactionType: get("transactionType"),
    propertyType: get("propertyType"),
    city: get("city"),
    minPrice: get("minPrice"),
    maxPrice: get("maxPrice"),
    sort: get("sort"),
    dir: get("dir"),
    page: get("page"),
    pageSize: get("pageSize"),
  });
}

export function propertyQueryString(query: Partial<PropertyListQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.transactionType) params.set("transactionType", query.transactionType);
  if (query.propertyType) params.set("propertyType", query.propertyType);
  if (query.city) params.set("city", query.city);
  if (query.minPrice !== undefined) params.set("minPrice", String(query.minPrice));
  if (query.maxPrice !== undefined) params.set("maxPrice", String(query.maxPrice));
  if (query.sort && query.sort !== "updated_at") params.set("sort", query.sort);
  if (query.dir && query.dir !== "desc") params.set("dir", query.dir);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  if (query.pageSize && query.pageSize !== 25) params.set("pageSize", String(query.pageSize));
  const s = params.toString();
  return s ? `?${s}` : "";
}
