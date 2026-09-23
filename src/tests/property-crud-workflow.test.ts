/**
 * Property CRUD workflow on PGlite + local storage driver (no live DATABASE_URL).
 */
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { resetEnvCache } from "@/lib/config/env";
import { logPropertyActivity } from "@/lib/properties/activity-log";
import type { AppTransaction } from "@/lib/db/tenant";
import { properties, propertyMedia, storageObjects } from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { localStorageDriver } from "@/lib/storage/drivers/local";
import { buildStorageKey } from "@/lib/storage/types";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import { memberships, organizations, users } from "@/lib/db/schema";

let harness: TestDatabase;
let storageDir: string;

const ORG = "org_prop";
const USER = "user_prop";

beforeAll(async () => {
  storageDir = await mkdtemp(path.join(tmpdir(), "nexa-storage-"));
  process.env.STORAGE_DRIVER = "local";
  process.env.LOCAL_STORAGE_PATH = storageDir;
  delete process.env.DATABASE_URL;
  resetEnvCache();

  harness = await createTestDatabase();
  await harness.db.insert(users).values({ id: USER, name: "Agent", email: "a@example.com" });
  await harness.db.insert(organizations).values({ id: ORG, name: "Prop Co", slug: "prop-co" });
  await harness.db.insert(memberships).values({
    id: "mem_prop",
    organizationId: ORG,
    userId: USER,
    role: "owner",
  });
});

afterAll(async () => {
  await harness?.close();
  await rm(storageDir, { recursive: true, force: true });
});

describe("property CRUD workflow", () => {
  let propertyId: string;
  let storageKey: string;

  it("creates a listing in draft", async () => {
    propertyId = await runInOrgContext(harness.db, ORG, async (tx) => {
      const [row] = await tx
        .insert(properties)
        .values({
          organizationId: ORG,
          title: "Loft 12",
          status: "draft",
          transactionType: "sale",
          price: "180000",
          city: "Pristina",
          createdById: USER,
        })
        .returning({ id: properties.id });

      await logPropertyActivity(tx as unknown as AppTransaction, {
        organizationId: ORG,
        propertyId: row!.id,
        type: "property_created",
        summary: "Loft 12 was created",
        actorUserId: USER,
      });

      return row!.id;
    });

    const rows = await runInOrgContext(harness.db, ORG, async (tx) =>
      tx.select().from(properties).where(eq(properties.id, propertyId)),
    );
    expect(rows[0]?.status).toBe("draft");
  });

  it("updates status to active and price", async () => {
    await runInOrgContext(harness.db, ORG, async (tx) => {
      await tx
        .update(properties)
        .set({ status: "active", price: "195000", publishedAt: new Date() })
        .where(eq(properties.id, propertyId));

      await logPropertyActivity(tx as unknown as AppTransaction, {
        organizationId: ORG,
        propertyId,
        type: "status_changed",
        summary: "Status → Active",
        actorUserId: USER,
      });
    });

    const [row] = await runInOrgContext(harness.db, ORG, async (tx) =>
      tx.select().from(properties).where(eq(properties.id, propertyId)),
    );
    expect(row?.status).toBe("active");
    expect(row?.price).toBe("195000.00");
  });

  it("stores media bytes locally and links metadata", async () => {
    storageKey = buildStorageKey(ORG, "media", "photo.png");
    const body = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    await localStorageDriver.put({
      organizationId: ORG,
      key: storageKey,
      body,
      mimeType: "image/png",
    });

    await runInOrgContext(harness.db, ORG, async (tx) => {
      const [obj] = await tx
        .insert(storageObjects)
        .values({
          organizationId: ORG,
          provider: "local",
          storageKey,
          mimeType: "image/png",
          byteSize: body.byteLength,
          createdById: USER,
        })
        .returning();

      await tx.insert(propertyMedia).values({
        organizationId: ORG,
        propertyId,
        storageObjectId: obj!.id,
        kind: "image",
        isCover: true,
      });
    });

    const onDisk = await readFile(path.join(storageDir, storageKey));
    expect(onDisk.byteLength).toBe(4);

    const media = await runInOrgContext(harness.db, ORG, async (tx) =>
      tx.select().from(propertyMedia).where(eq(propertyMedia.propertyId, propertyId)),
    );
    expect(media).toHaveLength(1);
  });

  it("archives then deletes the listing", async () => {
    await runInOrgContext(harness.db, ORG, async (tx) => {
      await tx
        .update(properties)
        .set({ status: "archived", archivedAt: new Date() })
        .where(eq(properties.id, propertyId));
    });

    await runInOrgContext(harness.db, ORG, async (tx) => {
      await tx.delete(properties).where(eq(properties.id, propertyId));
    });

    const left = await runInOrgContext(harness.db, ORG, async (tx) =>
      tx.select().from(properties).where(eq(properties.id, propertyId)),
    );
    expect(left).toHaveLength(0);
  });
});
