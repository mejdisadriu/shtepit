import { NotFoundError } from "@/lib/errors";

/**
 * Read-write token shape (Vercel / @vercel/blob): `vercel_blob_rw_<storeId>_<secret>`.
 * The store id is the fourth underscore-separated field; the secret may contain more `_`.
 * Matches @vercel/blob `parseStoreIdFromReadWriteToken` + `normalizeStoreId`.
 */
export function normalizeVercelBlobStoreId(storeId: string): string {
  return storeId.startsWith("store_") ? storeId.slice("store_".length) : storeId;
}

/** Fourth underscore-delimited field of `vercel_blob_rw_<storeId>_…`. */
export function parseStoreIdFromReadWriteToken(token: string): string {
  const segment = token.split("_")[3] ?? "";
  if (!segment) {
    throw new Error("Invalid BLOB_READ_WRITE_TOKEN: missing store id segment");
  }
  return normalizeVercelBlobStoreId(segment);
}

export function constructPrivateBlobObjectUrl(storeId: string, pathname: string): string {
  const normalized = normalizeVercelBlobStoreId(storeId);
  const path = pathname.replace(/^\/+/, "");
  return `https://${normalized}.private.blob.vercel-storage.com/${path}`;
}

type EdgeFetch = typeof globalThis.fetch;

/**
 * Reads a private blob by pathname using the runtime fetch (Workers-safe).
 * Mirrors @vercel/blob `get()` object-host behavior without importing undici.
 */
export async function readPrivateVercelBlobWithFetch(
  pathname: string,
  token: string,
  fetchImpl: EdgeFetch = globalThis.fetch,
): Promise<Buffer> {
  const storeId = parseStoreIdFromReadWriteToken(token);
  const url = constructPrivateBlobObjectUrl(storeId, pathname);

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      headers: {
        authorization: `Bearer ${token}`,
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Vercel Blob network error: ${detail}`, { cause: error });
  }

  if (response.status === 404) {
    throw new NotFoundError("File not found.");
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      `Vercel Blob unauthorized: ${response.status} ${response.statusText}`,
    );
  }

  if (!response.ok) {
    throw new Error(`Vercel Blob fetch failed: ${response.status} ${response.statusText}`);
  }

  const body = response.body;
  if (!body) {
    throw new Error("Vercel Blob response body is empty");
  }

  const arrayBuffer = await new Response(body).arrayBuffer();
  return Buffer.from(arrayBuffer);
}