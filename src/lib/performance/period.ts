/**
 * Performance reporting time windows.
 * Client-safe date math only — no DB.
 */
import { z } from "zod";

export const PERFORMANCE_PERIODS = ["week", "month", "quarter", "all", "custom"] as const;
export type PerformancePeriod = (typeof PERFORMANCE_PERIODS)[number];

export const performanceQuerySchema = z.object({
  period: z.enum(PERFORMANCE_PERIODS).optional().default("month"),
  from: z.string().optional(),
  to: z.string().optional(),
  sort: z
    .enum(["name", "properties", "deals", "commission", "clientsAdded"])
    .optional()
    .default("commission"),
  dir: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type PerformanceQuery = z.infer<typeof performanceQuerySchema>;

export type PerformanceRange = {
  period: PerformancePeriod;
  start: Date | null;
  end: Date | null;
  label: string;
};

function startOfDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + days);
  return x;
}

export function parsePerformanceQuery(
  searchParams: Record<string, string | string[] | undefined>,
): PerformanceQuery {
  const get = (key: string) => {
    const v = searchParams[key];
    return Array.isArray(v) ? v[0] : v;
  };
  return performanceQuerySchema.parse({
    period: get("period"),
    from: get("from"),
    to: get("to"),
    sort: get("sort"),
    dir: get("dir"),
  });
}

export function resolvePerformanceRange(query: PerformanceQuery, now = new Date()): PerformanceRange {
  const period = query.period;
  const today = startOfDay(now);

  if (period === "all") {
    return { period, start: null, end: null, label: "All time" };
  }

  if (period === "custom") {
    const from = query.from ? startOfDay(new Date(query.from)) : null;
    const to = query.to ? addDays(startOfDay(new Date(query.to)), 1) : null;
    return {
      period,
      start: from,
      end: to,
      label: from && query.to ? `${query.from} – ${query.to}` : "Custom range",
    };
  }

  if (period === "week") {
    const day = today.getUTCDay();
    const diff = day === 0 ? 6 : day - 1;
    const start = addDays(today, -diff);
    const end = addDays(start, 7);
    return { period, start, end, label: "This week" };
  }

  if (period === "quarter") {
    const month = today.getUTCMonth();
    const qStartMonth = Math.floor(month / 3) * 3;
    const start = new Date(Date.UTC(today.getUTCFullYear(), qStartMonth, 1));
    const end =
      qStartMonth === 9
        ? new Date(Date.UTC(today.getUTCFullYear() + 1, 0, 1))
        : new Date(Date.UTC(today.getUTCFullYear(), qStartMonth + 3, 1));
    return { period, start, end, label: "This quarter" };
  }

  // month (default)
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));
  return { period, start, end, label: "This month" };
}

export function performanceQueryString(query: Partial<PerformanceQuery>): string {
  const params = new URLSearchParams();
  if (query.period && query.period !== "month") params.set("period", query.period);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.sort && query.sort !== "commission") params.set("sort", query.sort);
  if (query.dir && query.dir !== "desc") params.set("dir", query.dir);
  const s = params.toString();
  return s ? `?${s}` : "";
}
