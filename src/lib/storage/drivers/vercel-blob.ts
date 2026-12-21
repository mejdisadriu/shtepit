import "server-only";

import { del, get, put } from "@vercel/blob";

import { env } from "@/lib/config/env";
import { AppError, NotConfiguredError, NotFoundError } from "@/lib/errors";
import { isCloudflareWorkersRuntime } from "@/lib/runtime/workers";
import { readPrivateVercelBlobWithFetch } from "@/lib/storage/vercel-blob-edge";

import type { PutObjectInput, StorageDriver, StoredObjectRef } from "../types";

function blobToken(): string | undefined {
  return env().BLOB_READ_WRITE_TOKEN?.trim() || undefined;
}

function commandOptions() {
  const token = blobToken();
  if (!token) {
    throw new NotConfiguredError("Object storage", ["BLOB_READ_WRITE_TOKEN"]);
  }
  return { token, access: "private" as const };
}

function wrapBlobSdkError(error: unknown, operation: "upload" | "read" | "delete"): never {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`[nexa/storage] vercel blob ${operation} failed`, { detail, error });

  if (/token|unauthorized|forbidden|401|403|access denied/i.test(detail)) {
    throw new NotConfiguredError("Photo uploads", [
      "BLOB_READ_WRITE_TOKEN (link Blob store with read-write token, then redeploy)",
    ]);
  }

  throw new AppError(
    "internal",
    operation === "upload"
      ? "Photo storage rejected the upload. Check Vercel Blob is linked to this project and redeploy."
      : "Photo storage is unavailable. Try again later.",
    { message: detail, cause: error },
  );
}

async function streamToBuffer(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
  const arrayBuffer = await new Response(stream).arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export const vercelBlobStorageDriver: StorageDriver = {
  provider: "vercel_blob",

  async put(input: PutObjectInput) {
    const buffer = Buffer.isBuffer(input.body) ? input.body : Buffer.from(input.body);
    try {
      const result = await put(input.key, buffer, {
        ...commandOptions(),
        contentType: input.mimeType,
        addRandomSuffix: false,
        allowOverwrite: true,
      });

      return {
        provider: "vercel_blob" as const,
        key: result.pathname,
        bucket: null,
        byteSize: buffer.byteLength,
      };
    } catch (error) {
      wrapBlobSdkError(error, "upload");
    }
  },

  async get(ref: StoredObjectRef) {
    if (ref.provider !== "vercel_blob") {
      throw new NotConfiguredError("Object storage", ["STORAGE_DRIVER"]);
    }

    try {
      const options = commandOptions();

      if (isCloudflareWorkersRuntime()) {
        return await readPrivateVercelBlobWithFetch(ref.key, options.token);
      }

      const result = await get(ref.key, options);
      if (!result?.stream) {
        throw new NotFoundError("File not found.");
      }

      return streamToBuffer(result.stream);
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      wrapBlobSdkError(error, "read");
    }
  },

  async delete(ref: StoredObjectRef) {
    if (ref.provider !== "vercel_blob") return;
    try {
      await del(ref.key, commandOptions());
    } catch (error) {
      wrapBlobSdkError(error, "delete");
    }
  },
};
