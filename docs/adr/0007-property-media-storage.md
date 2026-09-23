# 0007 — Property media and portable object storage

Status: accepted (Phase 3)

## Context

Listings need photos and documents. Blob bytes cannot live in PostgreSQL rows at
scale, but metadata must stay tenant-scoped with row-level security.

## Decision

1. **`storage_objects`** holds metadata (provider, key, mime, size). Bytes live
   in a **storage driver** selected by environment (`local` in development,
   `s3` / `r2` / `supabase` later without changing call sites).

2. **`property_media`** and **`property_documents`** reference
   `(organization_id, storage_object_id)` with composite foreign keys, same
   pattern as CRM notes referencing clients.

3. **Media service** (`lib/media/`) orchestrates: validate → store via driver →
   insert metadata → attach to property. UI never talks to S3 directly.

4. When storage is unconfigured, upload controls render explicit configuration
   guidance; no placeholder images.

## Consequences

- Adding a cloud provider means a new driver file and env vars, not a rewrite
  of property pages.
- Local driver writes under `.data/storage/` (gitignored) for dev and tests.
