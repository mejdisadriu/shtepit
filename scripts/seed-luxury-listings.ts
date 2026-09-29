/**
 * Inserts 20 luxury marketplace listings with photos (Unsplash → local/blob storage).
 *
 *   pnpm seed:luxury
 *
 * Requires DATABASE_URL, storage configured (local or vercel_blob), and an org owner.
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

import { LUXURY_SHOWCASE_LISTINGS } from "../src/lib/marketplace/luxury-showcase-seed.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL in .env.local");
  process.exit(1);
}

const client = postgres(url, { max: 1 });

function storageRoot(): string {
  return process.env.LOCAL_STORAGE_PATH?.trim() || path.join(process.cwd(), ".data", "storage");
}

async function storeImage(
  organizationId: string,
  actorUserId: string,
  filename: string,
  body: Buffer,
  mimeType: string,
): Promise<{ objectId: string; key: string }> {
  const driver = process.env.STORAGE_DRIVER?.trim() || "local";
  const objectId = crypto.randomUUID();
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const key = `${organizationId}/media/${objectId}-${safe}`;
  const checksum = createHash("sha256").update(body).digest("hex");

  if (driver === "vercel_blob") {
    const { put } = await import("@vercel/blob");
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token) throw new Error("BLOB_READ_WRITE_TOKEN required for vercel_blob");
    await put(key, body, {
      access: "private",
      token,
      contentType: mimeType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    await client`
      INSERT INTO storage_objects (
        id, organization_id, provider, storage_key, bucket,
        original_filename, mime_type, byte_size, checksum_sha256, created_by_id
      ) VALUES (
        ${objectId}, ${organizationId}, 'vercel_blob', ${key}, NULL,
        ${filename}, ${mimeType}, ${body.byteLength}, ${checksum}, ${actorUserId}
      )
    `;
    return { objectId, key };
  }

  const filePath = path.join(path.resolve(storageRoot()), key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, body);

  await client`
    INSERT INTO storage_objects (
      id, organization_id, provider, storage_key, bucket,
      original_filename, mime_type, byte_size, checksum_sha256, created_by_id
    ) VALUES (
      ${objectId}, ${organizationId}, 'local', ${key}, NULL,
      ${filename}, ${mimeType}, ${body.byteLength}, ${checksum}, ${actorUserId}
    )
  `;
  return { objectId, key };
}

async function fetchPhoto(url: string): Promise<{ buffer: Buffer; mimeType: string; name: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const mimeType = res.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
  const buffer = Buffer.from(await res.arrayBuffer());
  const name = url.includes("photo-") ? `${url.split("photo-")[1]?.slice(0, 12) ?? "luxury"}.jpg` : "luxury.jpg";
  return { buffer, mimeType, name: name.replace(/\?.*$/, "") };
}

try {
  const orgRows = await client`
    SELECT m.organization_id AS org_id, m.user_id AS user_id, o.slug
    FROM memberships m
    JOIN organizations o ON o.id = m.organization_id
    WHERE m.role = 'owner'
    ORDER BY o.created_at ASC
    LIMIT 1
  `;
  if (orgRows.length === 0) {
    console.error("No organization owner found. Create an account and org first.");
    process.exit(1);
  }

  const { org_id: orgId, user_id: userId, slug } = orgRows[0]!;

  await client`
    INSERT INTO organization_marketplace_settings (organization_id, enabled, show_agency_name, show_logo)
    VALUES (${orgId}, true, true, true)
    ON CONFLICT (organization_id) DO UPDATE SET enabled = true, updated_at = now()
  `;

  let created = 0;
  for (const listing of LUXURY_SHOWCASE_LISTINGS) {
    const existing = await client`
      SELECT id FROM properties
      WHERE organization_id = ${orgId} AND title = ${listing.title}
      LIMIT 1
    `;
    if (existing.length > 0) continue;

    const propertyRows = await client`
      INSERT INTO properties (
        organization_id, title, status, transaction_type, price, currency,
        city, neighborhood, country, property_type, bedrooms, bathrooms, size_sqm,
        furnished, amenities, description, marketplace_visible, published_at,
        listing_agent_id, created_by_id
      ) VALUES (
        ${orgId}, ${listing.title}, 'active', 'sale', ${String(listing.priceEur)}, 'EUR',
        ${listing.city}, ${listing.neighborhood}, 'XK', ${listing.propertyType},
        ${listing.bedrooms}, ${String(listing.bathrooms)}, ${String(listing.sizeSqm)},
        true, ${listing.amenities}, ${listing.description}, true, now(),
        ${userId}, ${userId}
      )
      RETURNING id
    `;
    const propertyId = propertyRows[0]!.id as string;

    let sort = 0;
    for (const photoUrl of listing.photos) {
      const { buffer, mimeType, name } = await fetchPhoto(photoUrl);
      const { objectId } = await storeImage(orgId, userId, name, buffer, mimeType);
      const mediaId = crypto.randomUUID();
      await client`
        INSERT INTO property_media (
          id, organization_id, property_id, storage_object_id, kind, sort_order, is_cover
        ) VALUES (
          ${mediaId}, ${orgId}, ${propertyId}, ${objectId}, 'image', ${sort}, ${sort === 0}
        )
      `;
      sort += 1;
    }
    created += 1;
  }

  console.log(`Luxury showcase: ${created} new listings for org "${slug}" (${orgId}).`);
  if (created === 0) {
    console.log("All titles already exist — delete duplicates or rename to re-seed.");
  }
} finally {
  await client.end();
}
