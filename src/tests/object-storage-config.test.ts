import { afterEach, describe, expect, it } from "vitest";

import { objectStorageMissingEnv } from "@/lib/config/integrations";
import { resetEnvCache } from "@/lib/config/env";

describe("objectStorageMissingEnv", () => {
  const envBackup = { ...process.env };

  afterEach(() => {
    process.env = { ...envBackup };
    resetEnvCache();
  });

  it("allows local driver off Vercel", () => {
    delete process.env.VERCEL;
    process.env.STORAGE_DRIVER = "local";
    delete process.env.BLOB_READ_WRITE_TOKEN;
    expect(objectStorageMissingEnv()).toEqual([]);
  });

  it("requires vercel_blob on Vercel", () => {
    process.env.VERCEL = "1";
    process.env.STORAGE_DRIVER = "local";
    expect(objectStorageMissingEnv()).toContain("STORAGE_DRIVER=vercel_blob");
  });

  it("requires blob token when driver is vercel_blob", () => {
    delete process.env.VERCEL;
    process.env.STORAGE_DRIVER = "vercel_blob";
    delete process.env.BLOB_READ_WRITE_TOKEN;
    expect(objectStorageMissingEnv()).toEqual(["BLOB_READ_WRITE_TOKEN"]);
  });

  it("accepts prefixed read-write token env names", () => {
    delete process.env.VERCEL;
    process.env.STORAGE_DRIVER = "vercel_blob";
    delete process.env.BLOB_READ_WRITE_TOKEN;
    process.env.MY_BLOB_READ_WRITE_TOKEN = "secret";
    resetEnvCache();
    expect(objectStorageMissingEnv()).toEqual([]);
  });
});
