/**
 * Mark legacy private-seller accounts (no real agency org) as account_kind = private.
 *
 *   pnpm backfill:private-kind
 *   pnpm backfill:private-kind -- --email=you@example.com
 */
import postgres from "postgres";

import {
  GUEST_LISTINGS_ORG_ID,
  GUEST_LISTINGS_ORG_SLUG,
} from "../src/lib/properties/guest-listings-config.ts";
import { ensureGuestListingsMembership } from "../src/lib/properties/guest-listings-org.ts";

const emailArg = process.argv.find((a) => a.startsWith("--email="))?.split("=")[1]?.trim().toLowerCase();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = postgres(url, { max: 1 });

try {
  const rows = await client<{ id: string; email: string; account_kind: string | null }[]>`
    SELECT u.id, u.email, u.account_kind
    FROM users u
    WHERE (${emailArg ?? null}::text IS NULL OR lower(u.email) = ${emailArg ?? ""})
  `;

  let updated = 0;
  for (const user of rows) {
    const memberships = await client<{ org_id: string; slug: string }[]>`
      SELECT m.organization_id AS org_id, o.slug
      FROM memberships m
      JOIN organizations o ON o.id = m.organization_id
      WHERE m.user_id = ${user.id}
    `;

    const agencyOrgs = memberships.filter(
      (m) => m.org_id !== GUEST_LISTINGS_ORG_ID && m.slug !== GUEST_LISTINGS_ORG_SLUG,
    );
    if (agencyOrgs.length > 0) continue;

    await ensureGuestListingsMembership(user.id);

    if (user.account_kind === "private") continue;

    await client`
      UPDATE users SET account_kind = 'private', updated_at = now()
      WHERE id = ${user.id}
    `;
    updated += 1;
    console.log(`private: ${user.email}`);
  }

  console.log(`Done. Updated ${updated} user(s).`);
} finally {
  await client.end();
}
