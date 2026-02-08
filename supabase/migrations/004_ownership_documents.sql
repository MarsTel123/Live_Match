-- Ownership documentation for house listings
-- Landlords must upload deed, title record, and tax records when adding a property.

-- Add ownership document columns to houses (storage paths; use Supabase Storage to resolve URLs)
ALTER TABLE houses ADD COLUMN IF NOT EXISTS ownership_deed_url TEXT;
ALTER TABLE houses ADD COLUMN IF NOT EXISTS ownership_title_record_url TEXT;
ALTER TABLE houses ADD COLUMN IF NOT EXISTS ownership_tax_records_url TEXT;

COMMENT ON COLUMN houses.ownership_deed_url IS 'Storage path or URL for deed document proving ownership';
COMMENT ON COLUMN houses.ownership_title_record_url IS 'Storage path or URL for title record';
COMMENT ON COLUMN houses.ownership_tax_records_url IS 'Storage path or URL for tax records';

-- Storage bucket: create in Supabase Dashboard > Storage > New bucket
-- Name: ownership-documents | Public: Yes (so stored URLs work) | Max size: 10MB
-- Allowed MIME: application/pdf, image/jpeg, image/png, image/webp
-- Uploads are done via API using service role; path format: {userId}/{uuid}-{type}.{ext}
