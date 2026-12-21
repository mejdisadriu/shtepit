import { afterEach, describe, expect, it, vi } from "vitest";

import { NotConfiguredError, NotFoundError } from "@/lib/errors";
import { isCloudflareWorkersRuntime } from "@/lib/runtime/workers";
import {
  constructPrivateBlobObjectUrl,
  normalizeVercelBlobStoreId,
  parseStoreIdFromReadWriteToken,
  readPrivateVercelBlobWithFetch,
} from "@/lib/storage/vercel-blob-edge";
import { vercelBlobStorageDriver } from "@/lib/storage/drivers/vercel-blob";
import { resetEnvCache } from "@/lib/config/env";

/** Documented shape: vercel_blob_rw_<storeId>_<secret> (secret may contain underscores). */
const TOKEN_WITH_SECRET = "vercel_blob_rw_AbC123_base64SecretWith_extra";

describe("vercel blob edge read helpers", () => {
  it("parses store id from full read-write token (4th underscore segment)", () => {
    expect(parseStoreIdFromReadWriteToken(TOKEN_WITH_SECRET)).toBe("AbC123");
  });

  it("normalizes store_ prefix like BLOB_STORE_ID values", () => {
    expect(normalizeVercelBlobStoreId("store_AbC123")).toBe("AbC123");
  });

  it("treats only the fourth underscore field as store id (later fields are secret)", () => {
    expect(parseStoreIdFromReadWriteToken("vercel_blob_rw_AbC123_part1_part2")).toBe("AbC123");
  });

  it("rejects tokens with too few segments", () => {
    expect(() => parseStoreIdFromReadWriteToken("vercel_blob_rw")).toThrow(/missing store id/i);
    expect(() => parseStoreIdFromReadWriteToken("")).toThrow(/missing store id/i);
  });

  it("builds private object host URL", () => {
    expect(constructPrivateBlobObjectUrl("AbC123", "org/media/photo.jpg")).toBe(
      "https://AbC123.private.blob.vercel-storage.com/org/media/photo.jpg",
    );
  });

  it("preserves pathname special characters (parity with SDK path concatenation)", () => {
    const pathname = "orgs/acme/media/foto ë (1).jpg";
    const url = constructPrivateBlobObjectUrl("AbC123", pathname);
    expect(url).toBe(
      `https://AbC123.private.blob.vercel-storage.com/${pathname}`,
    );
  });

  it("reads blob bytes with authorization header", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    });

    const buffer = await readPrivateVercelBlobWithFetch(
      "orgs/acme/media/a.png",
      TOKEN_WITH_SECRET,
      fetchMock,
    );

    expect(buffer.equals(Buffer.from([1, 2, 3]))).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
    const firstCall = fetchMock.mock.calls[0];
    expect(firstCall).toBeDefined();
    const [url, init] = firstCall as unknown as [string, RequestInit];
    expect(url).toBe(
      "https://AbC123.private.blob.vercel-storage.com/orgs/acme/media/a.png",
    );
    expect(init.headers).toMatchObject({
      authorization: `Bearer ${TOKEN_WITH_SECRET}`,
    });
  });

  it("maps 404 to NotFoundError", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
    await expect(
      readPrivateVercelBlobWithFetch("missing.png", TOKEN_WITH_SECRET, fetchMock),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("surfaces 401/403 as unauthorized errors", async () => {
    for (const status of [401, 403] as const) {
      const fetchMock = vi.fn(async () => new Response(null, { status }));
      await expect(
        readPrivateVercelBlobWithFetch("x.png", TOKEN_WITH_SECRET, fetchMock),
      ).rejects.toThrow(/unauthorized/i);
    }
  });

  it("surfaces 500 as fetch failed", async () => {
    const fetchMock = vi.fn(async () => new Response("err", { status: 500 }));
    await expect(
      readPrivateVercelBlobWithFetch("x.png", TOKEN_WITH_SECRET, fetchMock),
    ).rejects.toThrow(/fetch failed.*500/i);
  });

  it("wraps network failures", async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(
      readPrivateVercelBlobWithFetch("x.png", TOKEN_WITH_SECRET, fetchMock),
    ).rejects.toThrow(/network error/i);
  });

  it("rejects 200 responses with empty body", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    await expect(
      readPrivateVercelBlobWithFetch("x.png", TOKEN_WITH_SECRET, fetchMock),
    ).rejects.toThrow(/body is empty/i);
  });
});

describe("vercelBlobStorageDriver.get on Cloudflare Workers", () => {
  const envBackup = { ...process.env };

  afterEach(() => {
    process.env = { ...envBackup };
    resetEnvCache();
    vi.restoreAllMocks();
  });

  it("detects NEXA_RUNTIME=cloudflare", () => {
    expect(
      isCloudflareWorkersRuntime({ NEXA_RUNTIME: "cloudflare" } as unknown as NodeJS.ProcessEnv),
    ).toBe(true);
    expect(
      isCloudflareWorkersRuntime({ NEXA_RUNTIME: "node" } as unknown as NodeJS.ProcessEnv),
    ).toBe(false);
  });

  it("uses fetch-based read instead of @vercel/blob get", async () => {
    process.env.NEXA_RUNTIME = "cloudflare";
    process.env.STORAGE_DRIVER = "vercel_blob";
    process.env.BLOB_READ_WRITE_TOKEN = TOKEN_WITH_SECRET;
    resetEnvCache();

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(new Uint8Array([9]), { status: 200 }));

    const buffer = await vercelBlobStorageDriver.get({
      provider: "vercel_blob",
      key: "tenant/x.webp",
      bucket: null,
    });

    expect(buffer.equals(Buffer.from([9]))).toBe(true);
    expect(fetchSpy).toHaveBeenCalled();
  });

  it("maps blob 403 through driver to NotConfiguredError", async () => {
    process.env.NEXA_RUNTIME = "cloudflare";
    process.env.BLOB_READ_WRITE_TOKEN = TOKEN_WITH_SECRET;
    resetEnvCache();

    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 403 }));

    await expect(
      vercelBlobStorageDriver.get({
        provider: "vercel_blob",
        key: "tenant/x.webp",
        bucket: null,
      }),
    ).rejects.toBeInstanceOf(NotConfiguredError);
  });
});