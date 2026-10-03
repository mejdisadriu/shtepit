import {
  isKosovoCity,
  resolveKosovoCity,
  type KosovoCity,
} from "@/lib/geo/kosovo-cities";

export type PropertyCityRow = {
  id: string;
  city: string | null;
};

export type PropertyCityMigrationPlan = {
  alreadyCanonical: number;
  empty: number;
  toUpdate: { id: string; from: string; to: KosovoCity }[];
  needsReview: { id: string; city: string }[];
};

/** Classify property city values for safe bulk normalization (no guessing). */
export function planPropertyCityMigration(rows: PropertyCityRow[]): PropertyCityMigrationPlan {
  const plan: PropertyCityMigrationPlan = {
    alreadyCanonical: 0,
    empty: 0,
    toUpdate: [],
    needsReview: [],
  };

  for (const row of rows) {
    const raw = row.city?.trim();
    if (!raw) {
      plan.empty += 1;
      continue;
    }
    if (isKosovoCity(raw)) {
      plan.alreadyCanonical += 1;
      continue;
    }
    const resolved = resolveKosovoCity(raw);
    if (resolved) {
      plan.toUpdate.push({ id: row.id, from: raw, to: resolved });
      continue;
    }
    plan.needsReview.push({ id: row.id, city: raw });
  }

  return plan;
}
