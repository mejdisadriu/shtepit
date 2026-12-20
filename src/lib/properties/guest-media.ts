import "server-only";

import { eq } from "drizzle-orm";

import { isObjectStorageConfigured } from "@/lib/config/integrations";
import { properties, propertyMedia } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { NotConfiguredError, ForbiddenError } from "@/lib/errors";
import { storeObject } from "@/lib/media/service";
import { objectStorageMissingEnv } from "@/lib/config/integrations";
import { GUEST_LISTINGS_ORG_ID } from "@/lib/properties/guest-listings-config";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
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
  return "image/jpeg";
}

export async function uploadGuestPropertyImage(
  propertyId: string,
  file: File,
): Promise<void> {
  if (!isObjectStorageConfigured()) {
    throw new NotConfiguredError("Photo uploads", objectStorageMissingEnv());
  }
  if (!isImageFile(file)) {
    throw new ForbiddenError("Only image files are allowed (JPEG, PNG, WebP, HEIC).");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ForbiddenError("Image must be 8 MB or smaller.");
  }

  const [property] = await withOrgContext(GUEST_LISTINGS_ORG_ID, async (tx) =>
    tx
      .select({ id: properties.id, createdById: properties.createdById })
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1),
  );

  if (!property || property.createdById !== null) {
    throw new ForbiddenError("This listing cannot accept uploads.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await storeObject({
    organizationId: GUEST_LISTINGS_ORG_ID,
    actorUserId: null,
    category: "media",
    filename: file.name,
    mimeType: imageMimeType(file),
    body: buffer,
  });

  await withOrgContext(GUEST_LISTINGS_ORG_ID, async (tx) => {
    const existing = await tx
      .select({ value: propertyMedia.id })
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, propertyId));

    await tx.insert(propertyMedia).values({
      organizationId: GUEST_LISTINGS_ORG_ID,
      propertyId,
      storageObjectId: stored.id,
      kind: "image",
      sortOrder: existing.length,
      isCover: existing.length === 0,
    });
  });
}
