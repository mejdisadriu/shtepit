import { dealListQuerySchema, type DealListQuery } from "@/lib/validation/deals";

export function parseDealListQuery(
  searchParams: Record<string, string | string[] | undefined>,
): DealListQuery {
  const get = (key: string) => {
    const v = searchParams[key];
    return Array.isArray(v) ? v[0] : v;
  };

  return dealListQuerySchema.parse({
    q: get("q"),
    status: get("status"),
    assignedAgentId: get("assignedAgentId"),
    closeFrom: get("closeFrom"),
    closeTo: get("closeTo"),
    sort: get("sort"),
    dir: get("dir"),
    page: get("page"),
    pageSize: get("pageSize"),
  });
}

export function dealQueryString(query: Partial<DealListQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.assignedAgentId) params.set("assignedAgentId", query.assignedAgentId);
  if (query.closeFrom) params.set("closeFrom", query.closeFrom);
  if (query.closeTo) params.set("closeTo", query.closeTo);
  if (query.sort && query.sort !== "updated_at") params.set("sort", query.sort);
  if (query.dir && query.dir !== "desc") params.set("dir", query.dir);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  if (query.pageSize && query.pageSize !== 25) params.set("pageSize", String(query.pageSize));
  const s = params.toString();
  return s ? `?${s}` : "";
}
