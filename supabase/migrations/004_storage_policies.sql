-- ============================================================
-- NEOX FALCO QC — STORAGE BUCKET & POLICIES
-- Run this in Supabase SQL Editor after creating bucket
-- ============================================================

-- Create bucket (do this via UI or API)
-- Bucket name: qc-defect-images
-- Public: false (private bucket)

-- Policy: Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload QC images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'qc-defect-images');

-- Policy: Allow authenticated users to read their own uploads
CREATE POLICY "Users can read QC images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'qc-defect-images');

-- Policy: Allow authorized roles to delete images
CREATE POLICY "Admin can delete QC images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'qc-defect-images' AND auth.uid() IN (
  SELECT id FROM technicians WHERE role = 'Admin' AND active = true
));

-- Note: For production, use Signed URLs instead of public URLs
-- In frontend, use supabase.storage.from('qc-defect-images').createSignedUrl(path, 3600)
