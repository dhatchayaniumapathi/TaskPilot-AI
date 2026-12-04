-- ==============================================================================
-- Migration 001: Secure PDF Resume Storage (student_profiles + Storage RLS)
-- Safe, idempotent migration (preserves all existing user data).
-- ==============================================================================

-- 1. Add resume_storage_path column to student_profiles
ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS resume_storage_path TEXT;

-- 2. Restrict authenticated role UPDATE privileges on student_profiles
--    (exclude resume_* columns so resume metadata stays backend-controlled)
REVOKE UPDATE ON TABLE public.student_profiles FROM authenticated;
GRANT UPDATE (
  full_name,
  phone,
  grad_year,
  education,
  college,
  cgpa,
  skills
) ON TABLE public.student_profiles TO authenticated;

-- 3. Create/update private 'resumes' bucket (5 MB limit, PDF only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('resumes', 'resumes', FALSE, 5242880, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 4. Storage RLS policies on storage.objects (user-specific folder = auth.uid()::text)
DROP POLICY IF EXISTS "Users read own resumes" ON storage.objects;
CREATE POLICY "Users read own resumes"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users upload own resumes" ON storage.objects;
CREATE POLICY "Users upload own resumes"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users update own resumes" ON storage.objects;
CREATE POLICY "Users update own resumes"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own resumes" ON storage.objects;
CREATE POLICY "Users delete own resumes"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
