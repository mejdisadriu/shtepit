/**
 * Normalize property.city to canonical Kosovo municipalities where aliases match confidently.
 *
 *   pnpm normalize:cities          # apply updates
 *   pnpm normalize:cities --dry-run
 */
import postgres from "postgres";

import { planPropertyCityMigration } from "../src/lib/geo/property-city-migration.ts";
import { KOSOVO_CITIES } from "../src/lib/geo/kosovo-cities.ts";

const dryRun = process.argv.includes("--dry-run");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = postgres(url, { max: 1 });

try {
  console.log(`Kosovo municipalities (${KOSOVO_CITIES.length}):`);
  console.log(KOSOVO_CITIES.join(", "));
  console.log("");

  const rows = await client<{ id: string; city: string | null }[]>`
    SELECT id, city FROM properties
    WHERE city IS NOT NULL AND trim(city) <> ''
  `;

  const plan = planPropertyCityMigration(rows);

  console.log(`Properties with city set: ${rows.length}`);
  console.log(`  Already canonical: ${plan.alreadyCanonical}`);
  console.log(`  Empty (skipped): ${plan.empty}`);
  console.log(`  Will update (alias → canonical): ${plan.toUpdate.length}`);
  console.log(`  Needs manual review (unmatched): ${plan.needsReview.length}`);
  console.log("");

  if (plan.toUpdate.length > 0) {
    console.log("Sample updates (up to 20):");
    for (const row of plan.toUpdate.slice(0, 20)) {
      console.log(`  ${row.id}: "${row.from}" → "${row.to}"`);
    }
    if (plan.toUpdate.length > 20) {
      console.log(`  … and ${plan.toUpdate.length - 20} more`);
    }
    console.log("");
  }

  if (plan.needsReview.length > 0) {
    console.log("Needs manual review:");
    for (const row of plan.needsReview) {
      console.log(`  ${row.id}: "${row.city}"`);
    }
    console.log("");
  }

  if (dryRun) {
    console.log("Dry run — no rows updated.");
  } else if (plan.toUpdate.length > 0) {
    let updated = 0;
    for (const row of plan.toUpdate) {
      const result = await client`
        UPDATE properties
        SET city = ${row.to}, updated_at = now()
        WHERE id = ${row.id} AND city = ${row.from}
      `;
      updated += result.count;
    }
    console.log(`Applied ${updated} city normalization update(s).`);
  } else {
    console.log("Nothing to update.");
  }
} finally {
  await client.end();
}
