import { describe, expect, it } from "vitest";

import { evaluateSchemaReadiness } from "@/lib/diagnostics/schema-readiness";

describe("evaluateSchemaReadiness", () => {
  it("marks marketplace ready when migrations and columns are present", () => {
    const report = evaluateSchemaReadiness({
      appliedMigrations: [
        "0020_marketplace_expansion.sql",
        "0021_platform_admin.sql",
        "0001_foundation.sql",
      ],
      columnChecks: [
        { table: "properties", column: "listing_visibility", present: true },
        { table: "properties", column: "listing_moderation_status", present: true },
        { table: "organizations", column: "agency_status", present: true },
      ],
    });
    expect(report.pendingMigrations).toEqual([]);
    expect(report.marketplaceReady).toBe(true);
  });

  it("reports pending migrations when 0021 is missing", () => {
    const report = evaluateSchemaReadiness({
      appliedMigrations: ["0020_marketplace_expansion.sql"],
      columnChecks: [
        { table: "properties", column: "listing_visibility", present: true },
        { table: "properties", column: "listing_moderation_status", present: false },
        { table: "organizations", column: "agency_status", present: false },
      ],
    });
    expect(report.pendingMigrations).toEqual(["0021_platform_admin.sql"]);
    expect(report.marketplaceReady).toBe(false);
  });
});