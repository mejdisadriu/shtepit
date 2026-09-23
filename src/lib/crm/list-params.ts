import { clientListQuerySchema, type ClientListQuery } from "@/lib/validation/crm";

export function parseClientListQuery(
  searchParams: Record<string, string | string[] | undefined>,
): ClientListQuery {
  const get = (key: string) => {
    const v = searchParams[key];
    return Array.isArray(v) ? v[0] : v;
  };

  return clientListQuerySchema.parse({
    q: get("q"),
    stages: get("stages"),
    assigned: get("assigned"),
    assignedAgentId: get("assignedAgentId"),
    source: get("source"),
    urgency: get("urgency"),
    sort: get("sort"),
    dir: get("dir"),
    page: get("page"),
    pageSize: get("pageSize"),
  });
}

export function queryString(query: Partial<ClientListQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.stages?.length) params.set("stages", query.stages.join(","));
  if (query.assigned && query.assigned !== "any") params.set("assigned", query.assigned);
  if (query.assignedAgentId) params.set("assignedAgentId", query.assignedAgentId);
  if (query.source) params.set("source", query.source);
  if (query.urgency) params.set("urgency", query.urgency);
  if (query.sort && query.sort !== "last_activity_at") params.set("sort", query.sort);
  if (query.dir && query.dir !== "desc") params.set("dir", query.dir);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  if (query.pageSize && query.pageSize !== 25) params.set("pageSize", String(query.pageSize));
  const s = params.toString();
  return s ? `?${s}` : "";
}
