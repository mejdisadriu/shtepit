import "server-only";

import { del, get, put } from "@vercel/blob";

import { env } from "@/lib/config/env";
import { NotConfiguredError, NotFoundError } from "@/lib/errors";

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

async function streamToBuffer(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
  const arrayBuffer = await new Response(stream).arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export const vercelBlobStorageDriver: StorageDriver = {
  provider: "vercel_blob",

  async put(input: PutObjectInput) {
    const buffer = Buffer.isBuffer(input.body) ? input.body : Buffer.from(input.body);
    const result = await put(input.key, buffer, {
      ...commandOptions(),
      contentType: input.mimeType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });

    return {
      provider: "vercel_blob",
      key: result.pathname,
      bucket: null,
      byteSize: buffer.byteLength,
    };
  },

  async get(ref: StoredObjectRef) {
    if (ref.provider !== "vercel_blob") {
      throw new NotConfiguredError("Object storage", ["STORAGE_DRIVER"]);
    }

    const result = await get(ref.key, commandOptions());
    if (!result?.stream) {
      throw new NotFoundError("File not found.");
    }

    return streamToBuffer(result.stream);
  },

  async delete(ref: StoredObjectRef) {
    if (ref.provider !== "vercel_blob") return;
    await del(ref.key, commandOptions());
  },
};
