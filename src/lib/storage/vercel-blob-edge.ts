import { NotFoundError } from "@/lib/errors";

const DEFAULT_BLOB_API_BASE = "https://vercel.com/api/blob";

/** Vercel read-write tokens embed the store id as the fourth underscore segment. */
export function parseStoreIdFromReadWriteToken(token: string): string {
  const segment = token.split("_")[3] ?? "";
  if (!segment) {
    throw new Error("Invalid BLOB_READ_WRITE_TOKEN: missing store id segment");
  }
  return segment.startsWith("store_") ? segment.slice("store_".length) : segment;
}

export function constructPrivateBlobObjectUrl(storeId: string, pathname: string): string {
  const normalized = storeId.startsWith("store_") ? storeId.slice("store_".length) : storeId;
  const path = pathname.replace(/^\/+/, "");
  return `https://${normalized}.private.blob.vercel-storage.com/${path}`;
}

/**
 * Normalizes VERCEL_BLOB_API_URL / NEXT_PUBLIC_VERCEL_BLOB_API_URL for control-plane calls.
 * Prevents `https://vercel.com/` + `/api/blob?...` double-slash URLs when only the site origin is set.
 */
export function resolveVercelBlobApiBase(source: NodeJS.ProcessEnv = process.env): string {
  const override =
    source.VERCEL_BLOB_API_URL?.trim() || source.NEXT_PUBLIC_VERCEL_BLOB_API_URL?.trim();
  if (!override) {
    return DEFAULT_BLOB_API_BASE;
  }

  const withoutTrailing = override.replace(/\/+$/, "");
  if (withoutTrailing.endsWith("/api/blob")) {
    return withoutTrailing;
  }

  try {
    const parsed = new URL(withoutTrailing);
    if (parsed.pathname === "/" || parsed.pathname === "") {
      return `${withoutTrailing}/api/blob`;
    }
  } catch {
    return DEFAULT_BLOB_API_BASE;
  }

  return withoutTrailing;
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

  const response = await fetchImpl(url, {
    method: "GET",
    headers: {
      authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 404) {
    throw new NotFoundError("File not found.");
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