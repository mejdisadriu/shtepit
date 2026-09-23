import "server-only";

import { env } from "@/lib/config/env";
import { integrationStatus } from "@/lib/config/integrations";
import { NotConfiguredError } from "@/lib/errors";

import { localStorageDriver } from "./drivers/local";
import type { StorageDriver, StorageProviderId } from "./types";

const drivers: Partial<Record<StorageProviderId, StorageDriver>> = {
  local: localStorageDriver,
};

export function getStorageDriver(): StorageDriver {
  const driverId = env().STORAGE_DRIVER;
  const driver = drivers[driverId];
  if (!driver) {
    throw new NotConfiguredError(
      "Object storage",
      [`STORAGE_DRIVER=${driverId} (not implemented yet)`],
    );
  }
  if (driverId !== "local") {
    throw new NotConfiguredError("Object storage", [`${driverId} driver`]);
  }
  return driver;
}

export function isStorageReady(): boolean {
  try {
    getStorageDriver();
    return integrationStatus("object_storage").configured;
  } catch {
    return false;
  }
}
