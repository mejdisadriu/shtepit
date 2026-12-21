import { afterEach, describe, expect, it, vi } from "vitest";

import { NotFoundError } from "@/lib/errors";
import { isCloudflareWorkersRuntime } from "@/lib/runtime/workers";
import {
  constructPrivateBlobObjectUrl,
  parseStoreIdFromReadWriteToken,
  readPrivateVercelBlobWithFetch,
  resolveVercelBlobApiBase,
} from "@/lib/storage/vercel-blob-edge";
import { vercelBlobStorageDriver } from "@/lib/storage/drivers/vercel-blob";
import { resetEnvCache } from "@/lib/config/env";

const SAMPLE_TOKEN = "vercel_blob_rw_abcd1234efgh5678";

describe("vercel blob edge read helpers", () => {
  it("parses store id from read-write token", () => {
    expect(parseStoreIdFromReadWriteToken(SAMPLE_TOKEN)).toBe("abcd1234efgh5678");
  });

  it("builds private object host URL", () => {
    expect(constructPrivateBlobObjectUrl("abcd1234efgh5678", "org/media/photo.jpg")).toBe(
      "https://abcd1234efgh5678.private.blob.vercel-storage.com/org/media/photo.jpg",
    );
  });

  it("normalizes API base when env is only vercel.com origin", () => {
    expect(
      resolveVercelBlobApiBase({
        VERCEL_BLOB_API_URL: "https://vercel.com/",
      } as unknown as NodeJS.ProcessEnv),
    ).toBe("https://vercel.com/api/blob");
  });

  it("reads blob bytes with authorization header", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    });

    const buffer = await readPrivateVercelBlobWithFetch(
      "orgs/acme/media/a.png",
      SAMPLE_TOKEN,
      fetchMock,
    );

    expect(buffer.equals(Buffer.from([1, 2, 3]))).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
    const firstCall = fetchMock.mock.calls[0];
    expect(firstCall).toBeDefined();
    const [url, init] = firstCall as unknown as [string, RequestInit];
    expect(url).toBe(
      "https://abcd1234efgh5678.private.blob.vercel-storage.com/orgs/acme/media/a.png",
    );
    expect(init.headers).toMatchObject({
      authorization: `Bearer ${SAMPLE_TOKEN}`,
    });
  });

  it("maps 404 to NotFoundError", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
    await expect(
      readPrivateVercelBlobWithFetch("missing.png", SAMPLE_TOKEN, fetchMock),
    ).rejects.toBeInstanceOf(NotFoundError);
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
    process.env.BLOB_READ_WRITE_TOKEN = SAMPLE_TOKEN;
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
});