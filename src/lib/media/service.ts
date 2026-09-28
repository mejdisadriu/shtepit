import "server-only";

import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";

import type { OrgContext } from "@/lib/authz/guards";
import { propertyMedia, storageObjects } from "@/lib/db/schema";
import { withMarketplacePublicRead, withOrgContext } from "@/lib/db/tenant";
import { NotConfiguredError, NotFoundError } from "@/lib/errors";
import { getStorageDriver, isStorageReady } from "@/lib/storage";
import { buildStorageKey, type StoredObjectRef } from "@/lib/storage/types";

export type MediaUploadInput = {
  organizationId: string;
  actorUserId: string;
  category: "media" | "documents";
  filename: string;
  mimeType: string;
  body: Buffer;
};

export type StoredMediaRecord = {
  id: string;
  ref: StoredObjectRef;
  mimeType: string;
  byteSize: number;
  originalFilename: string | null;
  publicUrl: string;
};

export function publicUrlForObject(organizationId: string, objectId: string): string {
  return `/api/storage/${organizationId}/${objectId}`;
}

export async function storeObject(input: MediaUploadInput): Promise<StoredMediaRecord> {
  if (!isStorageReady()) {
    throw new NotConfiguredError("Object storage", ["STORAGE_DRIVER"]);
  }

  const driver = getStorageDriver();
  const key = buildStorageKey(input.organizationId, input.category, input.filename);
  const checksum = createHash("sha256").update(input.body).digest("hex");

  const handle = await driver.put({
    organizationId: input.organizationId,
    key,
    body: input.body,
    mimeType: input.mimeType,
  });

  const [row] = await withOrgContext(input.organizationId, async (tx) => {
    return tx
      .insert(storageObjects)
      .values({
        organizationId: input.organizationId,
        provider: driver.provider,
        storageKey: handle.key,
        bucket: handle.bucket ?? null,
        originalFilename: input.filename,
        mimeType: input.mimeType,
        byteSize: handle.byteSize,
        checksumSha256: checksum,
        createdById: input.actorUserId,
      })
      .returning();
  });

  const ref: StoredObjectRef = {
    provider: row!.provider as StoredObjectRef["provider"],
    key: row!.storageKey,
    bucket: row!.bucket,
  };

  return {
    id: row!.id,
    ref,
    mimeType: row!.mimeType,
    byteSize: row!.byteSize,
    originalFilename: row!.originalFilename,
    publicUrl: publicUrlForObject(input.organizationId, row!.id),
  };
}

export async function readStoredObject(
  context: OrgContext,
  objectId: string,
): Promise<{ buffer: Buffer; mimeType: string; filename: string | null }> {
  const [row] = await withOrgContext(context.organization.id, async (tx) => {
    return tx
      .select()
      .from(storageObjects)
      .where(eq(storageObjects.id, objectId))
      .limit(1);
  });

  if (!row) throw new NotFoundError("File not found.");

  const driver = getStorageDriver();
  const buffer = await driver.get({
    provider: row.provider as StoredObjectRef["provider"],
    key: row.storageKey,
    bucket: row.bucket,
  });

  return { buffer, mimeType: row.mimeType, filename: row.originalFilename };
}

export async function readPublicMarketplaceMedia(
  propertyId: string,
  mediaId: string,
): Promise<{ buffer: Buffer; mimeType: string; filename: string | null } | null> {
  if (!isStorageReady()) {
    return null;
  }

  return withMarketplacePublicRead(async (tx) => {
    const [link] = await tx
      .select({
        storageObjectId: propertyMedia.storageObjectId,
        organizationId: propertyMedia.organizationId,
      })
      .from(propertyMedia)
      .where(and(eq(propertyMedia.id, mediaId), eq(propertyMedia.propertyId, propertyId)))
      .limit(1);

    if (!link) return null;

    const [row] = await tx
      .select()
      .from(storageObjects)
      .where(
        and(
          eq(storageObjects.id, link.storageObjectId),
          eq(storageObjects.organizationId, link.organizationId),
        ),
      )
      .limit(1);

    if (!row) return null;

    const driver = getStorageDriver();
    try {
      const buffer = await driver.get({
        provider: row.provider as StoredObjectRef["provider"],
        key: row.storageKey,
        bucket: row.bucket,
      });

      return { buffer, mimeType: row.mimeType, filename: row.originalFilename };
    } catch (error) {
      console.error("[nexa/media] readPublicMarketplaceMedia failed", {
        propertyId,
        mediaId,
        provider: row.provider,
        storageKey: row.storageKey,
        error,
      });
      return null;
    }
  });
}
