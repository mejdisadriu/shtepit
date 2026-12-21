import "server-only";

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/config/env";
import { NotConfiguredError } from "@/lib/errors";

import type { PutObjectInput, StorageDriver, StoredObjectRef } from "../types";

function rootDir(): string {
  const configured = env().LOCAL_STORAGE_PATH;
  return configured ?? path.join(process.cwd(), ".data", "storage");
}

function absolutePath(key: string): string {
  const root = path.resolve(/* turbopackIgnore: true */ rootDir());
  const resolved = path.resolve(root, key);
  if (!resolved.startsWith(root + path.sep) && resolved !== root) {
    throw new Error("Invalid storage key");
  }
  return resolved;
}

export const localStorageDriver: StorageDriver = {
  provider: "local",

  async put(input: PutObjectInput) {
    const filePath = absolutePath(input.key);
    await mkdir(path.dirname(filePath), { recursive: true });
    const buffer = Buffer.isBuffer(input.body) ? input.body : Buffer.from(input.body);
    await writeFile(filePath, buffer);
    return {
      provider: "local",
      key: input.key,
      bucket: null,
      byteSize: buffer.byteLength,
    };
  },

  async get(ref: StoredObjectRef) {
    if (ref.provider !== "local") {
      throw new NotConfiguredError("Object storage", ["STORAGE_DRIVER"]);
    }
    return readFile(/* turbopackIgnore: true */ absolutePath(ref.key));
  },

  async delete(ref: StoredObjectRef) {
    if (ref.provider !== "local") return;
    await rm(absolutePath(ref.key), { force: true });
  },

  publicUrl(ref: StoredObjectRef, organizationId: string) {
    if (ref.provider !== "local") return null;
    return `/api/files/${organizationId}/${encodeURIComponent(ref.key)}`;
  },
};
