-- Allow Vercel Blob as an object storage provider.
ALTER TABLE storage_objects DROP CONSTRAINT IF EXISTS storage_objects_provider_valid;
ALTER TABLE storage_objects ADD CONSTRAINT storage_objects_provider_valid CHECK (
  provider IN ('local', 's3', 'r2', 'supabase', 'vercel_blob')
);
