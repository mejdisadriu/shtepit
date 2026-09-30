import "server-only";

import { eq } from "drizzle-orm";

import type { OrgContext } from "@/lib/authz/guards";
import { logPropertyActivity } from "@/lib/properties/activity-log";
import { canUpdateProperty } from "@/lib/properties/authorization";
import { propertyDocuments, propertyMedia, properties, storageObjects } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { storeObject } from "@/lib/media/service";
import { getStorageDriver } from "@/lib/storage";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_DOC_BYTES = 15 * 1024 * 1024;

const IMAGE_NAME_PATTERN = /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i;

function isImageFile(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  return IMAGE_NAME_PATTERN.test(file.name);
}

function imageMimeType(file: File): string {
  if (file.type.startsWith("image/")) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".heic")) return "image/heic";
  if (lower.endsWith(".heif")) return "image/heif";
  if (lower.endsWith(".avif")) return "image/avif";
  return "image/jpeg";
}

async function assertCanEdit(context: OrgContext, propertyId: string) {
  const [row] = await withOrgContext(context.organization.id, async (tx) => {
    return tx
      .select({
        listingAgentId: properties.listingAgentId,
        createdById: properties.createdById,
      })
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1);
  });
  if (!row) throw new NotFoundError("Property not found.");
  if (!canUpdateProperty(context.role, context.user.id, row)) {
    throw new ForbiddenError("You cannot modify media for this property.");
  }
}

export async function uploadPropertyImage(
  context: OrgContext,
  propertyId: string,
  file: File,
): Promise<void> {
  await assertCanEdit(context, propertyId);
  if (!isImageFile(file)) {
    throw new ForbiddenError("Only image files are allowed here (JPEG, PNG, WebP, HEIC).");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ForbiddenError("Image must be 8 MB or smaller.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await storeObject({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    category: "media",
    filename: file.name,
    mimeType: imageMimeType(file),
    body: buffer,
  });

  await withOrgContext(context.organization.id, async (tx) => {
    const existing = await tx
      .select({ value: propertyMedia.id })
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, propertyId));

    const [media] = await tx
      .insert(propertyMedia)
      .values({
        organizationId: context.organization.id,
        propertyId,
        storageObjectId: stored.id,
        kind: "image",
        sortOrder: existing.length,
        isCover: existing.length === 0,
      })
      .returning();

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: "media_added",
      summary: "Photo added",
      actorUserId: context.user.id,
      metadata: { mediaId: media!.id },
    });
  });
}

export async function uploadPropertyDocument(
  context: OrgContext,
  propertyId: string,
  label: string,
  file: File,
): Promise<void> {
  await assertCanEdit(context, propertyId);
  if (file.size > MAX_DOC_BYTES) {
    throw new ForbiddenError("Document must be 15 MB or smaller.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await storeObject({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    category: "documents",
    filename: file.name,
    mimeType: file.type || "application/octet-stream",
    body: buffer,
  });

  await withOrgContext(context.organization.id, async (tx) => {
    await tx.insert(propertyDocuments).values({
      organizationId: context.organization.id,
      propertyId,
      storageObjectId: stored.id,
      label,
    });

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: "document_added",
      summary: `Document: ${label}`,
      actorUserId: context.user.id,
    });
  });
}

export async function removePropertyMedia(
  context: OrgContext,
  mediaId: string,
): Promise<void> {
  const [row] = await withOrgContext(context.organization.id, async (tx) => {
    return tx.select().from(propertyMedia).where(eq(propertyMedia.id, mediaId)).limit(1);
  });
  if (!row) throw new NotFoundError("Media not found.");
  await assertCanEdit(context, row.propertyId);

  await withOrgContext(context.organization.id, async (tx) => {

    const [obj] = await tx
      .select()
      .from(storageObjects)
      .where(eq(storageObjects.id, row.storageObjectId))
      .limit(1);

    await tx.delete(propertyMedia).where(eq(propertyMedia.id, mediaId));

    if (obj) {
      await tx.delete(storageObjects).where(eq(storageObjects.id, obj.id));
      try {
        const driver = getStorageDriver();
        await driver.delete({
          provider: obj.provider as "local",
          key: obj.storageKey,
          bucket: obj.bucket,
        });
      } catch {
        // metadata removed; orphaned bytes are preferable to cross-tenant leaks
      }
    }

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId: row.propertyId,
      type: "media_removed",
      summary: "Photo removed",
      actorUserId: context.user.id,
    });
  });
}
