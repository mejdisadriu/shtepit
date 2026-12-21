/**
 * Cloudflare Workers write-path analysis (@vercel/blob put/delete).
 *
 * Cannot be fully validated in Vitest without a real Worker + Blob store:
 * - undici ALPN behavior on Workers fetch/subconnect
 * - TLS to vercel.com/api/blob control plane
 * - multipart upload streams and size limits on Workers
 *
 * These tests document runtime branching and prove Node/Vercel paths still call the SDK.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { resetEnvCache } from "@/lib/config/env";
import { vercelBlobStorageDriver } from "@/lib/storage/drivers/vercel-blob";

const blobMocks = vi.hoisted(() => ({
  put: vi.fn(async () => ({
    pathname: "k/file.png",
    url: "https://example.blob.vercel-storage.com/k/file.png",
  })),
  get: vi.fn(),
  del: vi.fn(async () => undefined),
}));

vi.mock("@vercel/blob", () => blobMocks);

const TOKEN = "vercel_blob_rw_AbC123_secret";

describe("vercel blob upload/delete vs Cloudflare runtime", () => {
  const envBackup = { ...process.env };

  afterEach(() => {
    process.env = { ...envBackup };
    resetEnvCache();
    vi.clearAllMocks();
  });

  it("still uses @vercel/blob put on Cloudflare (undici control-plane — same ALPN class as SDK)", async () => {
    process.env.NEXA_RUNTIME = "cloudflare";
    process.env.BLOB_READ_WRITE_TOKEN = TOKEN;
    resetEnvCache();

    await vercelBlobStorageDriver.put({
      organizationId: "org",
      key: "k/file.png",
      body: Buffer.from([1]),
      mimeType: "image/png",
    });

    expect(blobMocks.put).toHaveBeenCalledOnce();
  });

  it("still uses @vercel/blob del on Cloudflare", async () => {
    process.env.NEXA_RUNTIME = "cloudflare";
    process.env.BLOB_READ_WRITE_TOKEN = TOKEN;
    resetEnvCache();

    await vercelBlobStorageDriver.delete({
      provider: "vercel_blob",
      key: "k/file.png",
      bucket: null,
    });

    expect(blobMocks.del).toHaveBeenCalledOnce();
  });

  it("does not route read through SDK get when NEXA_RUNTIME=cloudflare", async () => {
    process.env.NEXA_RUNTIME = "cloudflare";
    process.env.BLOB_READ_WRITE_TOKEN = TOKEN;
    resetEnvCache();

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(new Uint8Array([1]), { status: 200 }));

    await vercelBlobStorageDriver.get({
      provider: "vercel_blob",
      key: "k/file.png",
      bucket: null,
    });

    expect(fetchSpy).toHaveBeenCalled();
    expect(blobMocks.get).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});