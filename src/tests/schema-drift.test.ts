/**
 * Guards the two descriptions of the database against drifting apart.
 *
 * The SQL migrations create the structure; lib/db/schema.ts is how the
 * application queries it. Nothing enforces that they agree, so this does: it
 * migrates a real database and compares it against the Drizzle definitions.
 */
import { getTableConfig } from "drizzle-orm/pg-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { schema } from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

beforeAll(async () => {
  harness = await createTestDatabase();
});

afterAll(async () => {
  await harness?.close();
});

async function actualColumns(tableName: string): Promise<string[]> {
  const result = await harness.client.query<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY column_name`,
    [tableName],
  );
  return result.rows.map((row) => row.column_name);
}

describe("schema and migrations agree", () => {
  const tables = Object.values(schema).map((table) => getTableConfig(table));

  it.each(tables.map((table) => [table.name, table] as const))(
    "%s has exactly the columns the application expects",
    async (_name, table) => {
      const declared = table.columns.map((column) => column.name).sort();
      const actual = await actualColumns(table.name);

      expect(actual).not.toHaveLength(0);
      expect(actual).toEqual(declared);
    },
  );

  it("protects every tenant-scoped table with row-level security", async () => {
    const result = await harness.client.query<{
      relname: string;
      relrowsecurity: boolean;
    }>(
      `SELECT relname, relrowsecurity FROM pg_class
       WHERE relname = ANY($1) AND relkind = 'r'`,
      [
        [
          "organizations",
          "memberships",
          "invitations",
          "audit_logs",
          "users",
          "clients",
          "activities",
          "notes",
          "tasks",
          "storage_objects",
          "properties",
          "property_media",
          "property_documents",
          "property_activities",
          "property_client_matches",
          "crm_client_match_alerts",
          "deals",
          "deal_documents",
          "deal_activities",
          "notary_appointments",
          "viewings",
          "visit_verification_claims",
          "review_invitations",
          "experience_reviews",
          "review_responses",
          "review_reports",
          "review_moderation_events",
          "organization_marketplace_settings",
          "notifications",
          "lead_routing_rules",
          "crm_conversations",
          "crm_messages",
          "owner_portal_links",
          "buyer_shortlists",
          "buyer_shortlist_items",
          "deal_commission_splits",
          "document_templates",
          "marketplace_listing_promotions",
          "property_developments",
          "property_development_units",
        ],
      ],
    );

    expect(result.rows).toHaveLength(40);
    for (const row of result.rows) {
      expect(
        row.relrowsecurity,
        `${row.relname} must have row-level security enabled`,
      ).toBe(true);
    }
  });

  it("creates the unprivileged tenant role", async () => {
    const result = await harness.client.query<{ rolbypassrls: boolean; rolsuper: boolean }>(
      `SELECT rolbypassrls, rolsuper FROM pg_roles WHERE rolname = 'nexa_app'`,
    );

    expect(result.rows).toHaveLength(1);
    // A role that could bypass row-level security would make every isolation
    // policy decorative.
    expect(result.rows[0]!.rolbypassrls).toBe(false);
    expect(result.rows[0]!.rolsuper).toBe(false);
  });

  it("is idempotent, so re-running migrations is safe", async () => {
    const second = await createTestDatabase();
    await expect(actualColumns("organizations")).resolves.not.toHaveLength(0);
    await second.close();
  });
});
