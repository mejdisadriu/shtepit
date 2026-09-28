/**
 * Portable object storage — provider-agnostic types.
 *
 * Implementations: local (Phase 3), s3/r2/supabase (future). Property and
 * media code depend only on this interface.
 */
export type StorageProviderId = "local" | "s3" | "r2" | "supabase" | "vercel_blob";

export type StoredObjectRef = {
  provider: StorageProviderId;
  key: string;
  bucket?: string | null;
};

export type PutObjectInput = {
  organizationId: string;
  key: string;
  body: Buffer | Uint8Array;
  mimeType: string;
  bucket?: string | null;
};

export type StorageObjectHandle = StoredObjectRef & {
  byteSize: number;
};

export interface StorageDriver {
  readonly provider: StorageProviderId;

  /** Writes bytes; key must be unique within the organization prefix. */
  put(input: PutObjectInput): Promise<StorageObjectHandle>;

  /** Reads full object bytes. */
  get(ref: StoredObjectRef): Promise<Buffer>;

  /** Removes bytes; idempotent if already absent. */
  delete(ref: StoredObjectRef): Promise<void>;

  /**
   * Optional URL for browser access. Local driver returns an app-relative path
   * served by an authenticated API route.
   */
  publicUrl?(ref: StoredObjectRef, organizationId: string): string | null;
}

/** Builds tenant-scoped storage keys: orgId/category/uuid-filename */
export function buildStorageKey(
  organizationId: string,
  category: "media" | "documents",
  filename: string,
): string {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const id = crypto.randomUUID();
  return `${organizationId}/${category}/${id}-${safe}`;
}
