-- ==============================================================================
-- TaskPilot AI - PostgreSQL Database Schema (Supabase Auth + Least-Privilege)
-- Safe & idempotent DDL: can be executed in Supabase SQL Editor.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Helper Function: Automatic updated_at Timestamp
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 1. Subscription Plans (Public Read-Only Catalog)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id TEXT PRIMARY KEY CHECK (id IN ('free', 'pro', 'premium')),
  name TEXT NOT NULL,
  price_inr INTEGER NOT NULL CHECK (price_inr >= 0),
  billing_period TEXT NOT NULL DEFAULT 'month',
  description TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_subscription_plans_updated_at ON public.subscription_plans;
CREATE TRIGGER trg_subscription_plans_updated_at
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Jobs (Public Read-Only Catalog)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.jobs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  initials VARCHAR(8) NOT NULL,
  color VARCHAR(16) NOT NULL,
  location TEXT NOT NULL,
  work_mode TEXT NOT NULL CHECK (work_mode IN ('Remote', 'Hybrid', 'On-site')),
  role_type TEXT NOT NULL CHECK (role_type IN ('Internship', 'Entry-Level')),
  stipend TEXT NOT NULL,
  duration TEXT NOT NULL,
  eligibility TEXT NOT NULL,
  min_grad_year INTEGER NOT NULL,
  max_grad_year INTEGER NOT NULL,
  required_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT NOT NULL,
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  qualifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  posted_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_jobs_grad_year_range CHECK (max_grad_year >= min_grad_year)
);

CREATE INDEX IF NOT EXISTS idx_jobs_work_mode ON public.jobs (work_mode);
CREATE INDEX IF NOT EXISTS idx_jobs_role_type ON public.jobs (role_type);
CREATE INDEX IF NOT EXISTS idx_jobs_posted_date ON public.jobs (posted_date DESC);

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 3. Student Profiles (Linked 1:1 to Supabase auth.users)
--    Note: UNIQUE on auth_user_id automatically creates the lookup index.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT DEFAULT '',
  grad_year INTEGER CHECK (grad_year BETWEEN 2000 AND 2100),
  education TEXT NOT NULL DEFAULT '',
  college TEXT DEFAULT '',
  cgpa TEXT DEFAULT '',
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  resume_file_name TEXT,
  resume_file_size BIGINT CHECK (resume_file_size IS NULL OR resume_file_size >= 0),
  resume_uploaded_at TIMESTAMPTZ,
  resume_storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON public.student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at
  BEFORE UPDATE ON public.student_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 4. Student Projects (Owned via profile_id -> student_profiles.auth_user_id)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  tech TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_projects_profile_id
  ON public.student_projects (profile_id);

DROP TRIGGER IF EXISTS trg_student_projects_updated_at ON public.student_projects;
CREATE TRIGGER trg_student_projects_updated_at
  BEFORE UPDATE ON public.student_projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 5. Saved Jobs (Owned via profile_id -> student_profiles.auth_user_id)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.saved_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_saved_jobs_profile_job UNIQUE (profile_id, job_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_jobs_profile_id
  ON public.saved_jobs (profile_id);

-- ------------------------------------------------------------------------------
-- 6. Applications (Owned via profile_id -> student_profiles.auth_user_id)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  job_id TEXT REFERENCES public.jobs(id) ON DELETE SET NULL,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  location TEXT DEFAULT '',
  work_mode TEXT NOT NULL DEFAULT 'On-site' CHECK (work_mode IN ('Remote', 'Hybrid', 'On-site')),
  applied_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'Applied' CHECK (status IN ('Applied', 'Pending', 'Shortlisted', 'Rejected')),
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_applications_profile_id ON public.applications (profile_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications (status);

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 7. User Subscriptions (Read-only to authenticated users; backend-managed)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired')),
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_plan_id
  ON public.user_subscriptions (plan_id);

DROP TRIGGER IF EXISTS trg_user_subscriptions_updated_at ON public.user_subscriptions;
CREATE TRIGGER trg_user_subscriptions_updated_at
  BEFORE UPDATE ON public.user_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ==============================================================================
-- SECTION A: SQL GRANT PERMISSIONS (Table & Column-Level Access)
-- Note: Primary keys use gen_random_uuid() or TEXT, so no sequence GRANTs needed.
-- ==============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Reset default privileges on all tables to least privilege
REVOKE ALL ON TABLE
  public.subscription_plans,
  public.jobs,
  public.student_profiles,
  public.student_projects,
  public.saved_jobs,
  public.applications,
  public.user_subscriptions
FROM PUBLIC, anon, authenticated;

-- Trusted backend privileges:
-- The Express backend connects via server-side DATABASE_URL (postgres owner role),
-- and Supabase's service_role also requires full table access for backend operations.
-- Never expose DATABASE_URL or service_role keys to the frontend.
GRANT ALL ON TABLE
  public.subscription_plans,
  public.jobs,
  public.student_profiles,
  public.student_projects,
  public.saved_jobs,
  public.applications,
  public.user_subscriptions
TO service_role;

-- Public read-only catalogs
GRANT SELECT ON TABLE public.subscription_plans TO anon, authenticated;
GRANT SELECT ON TABLE public.jobs TO anon, authenticated;

-- Student profiles:
-- authenticated users may read their own row and update ONLY non-identity,
-- non-resume profile fields. auth_user_id, email, resume_* columns, id,
-- created_at, updated_at, INSERT, and DELETE are restricted to the trusted backend.
GRANT SELECT ON TABLE public.student_profiles TO authenticated;
GRANT UPDATE (
  full_name,
  phone,
  grad_year,
  education,
  college,
  cgpa,
  skills
) ON TABLE public.student_profiles TO authenticated;

-- User-owned workspace tables:
-- student_projects & applications restrict UPDATE to mutable content columns
-- (excluding id, profile_id, created_at, and trigger-managed updated_at).
-- saved_jobs allows SELECT, INSERT, DELETE only (bookmarks are not updated).
GRANT SELECT, INSERT, DELETE ON TABLE public.student_projects TO authenticated;
GRANT UPDATE (
  title,
  tech,
  description
) ON TABLE public.student_projects TO authenticated;

GRANT SELECT, INSERT, DELETE ON TABLE public.saved_jobs TO authenticated;

GRANT SELECT, INSERT, DELETE ON TABLE public.applications TO authenticated;
GRANT UPDATE (
  job_id,
  company,
  role,
  location,
  work_mode,
  applied_date,
  status,
  notes
) ON TABLE public.applications TO authenticated;

-- User subscriptions: strictly read-only for authenticated users (mutations are backend-only)
GRANT SELECT ON TABLE public.user_subscriptions TO authenticated;

-- ==============================================================================
-- SECTION B: ROW LEVEL SECURITY (RLS) POLICIES (Row-Level Access)
-- Protects direct Supabase client (anon/authenticated) access.
-- Privileged backend PostgreSQL connections (such as the Express pg pool) bypass
-- RLS unless a scoped non-privileged role and tested transaction setup are used;
-- therefore, Express enforces verified Supabase Auth tokens and ownership checks.
-- ==============================================================================
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

-- Catalogs: readable by anon and authenticated
DROP POLICY IF EXISTS "Public read subscription plans" ON public.subscription_plans;
CREATE POLICY "Public read subscription plans"
  ON public.subscription_plans FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Public read jobs" ON public.jobs;
CREATE POLICY "Public read jobs"
  ON public.jobs FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Student profiles: read & update own row only; column-level GRANT blocks auth_user_id/email updates
DROP POLICY IF EXISTS "Users read own profile" ON public.student_profiles;
CREATE POLICY "Users read own profile"
  ON public.student_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = auth_user_id);

DROP POLICY IF EXISTS "Users update own profile" ON public.student_profiles;
CREATE POLICY "Users update own profile"
  ON public.student_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = auth_user_id)
  WITH CHECK (auth.uid() = auth_user_id);

-- Student projects: full CRUD strictly on own profile
DROP POLICY IF EXISTS "Users manage own projects" ON public.student_projects;
CREATE POLICY "Users manage own projects"
  ON public.student_projects FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_profiles sp
      WHERE sp.id = student_projects.profile_id
        AND sp.auth_user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.student_profiles sp
      WHERE sp.id = student_projects.profile_id
        AND sp.auth_user_id = auth.uid()
    )
  );

-- Saved jobs: full CRUD strictly on own profile
DROP POLICY IF EXISTS "Users manage own saved jobs" ON public.saved_jobs;
CREATE POLICY "Users manage own saved jobs"
  ON public.saved_jobs FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_profiles sp
      WHERE sp.id = saved_jobs.profile_id
        AND sp.auth_user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.student_profiles sp
      WHERE sp.id = saved_jobs.profile_id
        AND sp.auth_user_id = auth.uid()
    )
  );

-- Applications: full CRUD strictly on own profile
DROP POLICY IF EXISTS "Users manage own applications" ON public.applications;
CREATE POLICY "Users manage own applications"
  ON public.applications FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_profiles sp
      WHERE sp.id = applications.profile_id
        AND sp.auth_user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.student_profiles sp
      WHERE sp.id = applications.profile_id
        AND sp.auth_user_id = auth.uid()
    )
  );

-- User subscriptions: SELECT ONLY for authenticated users
DROP POLICY IF EXISTS "Users read own subscription" ON public.user_subscriptions;
CREATE POLICY "Users read own subscription"
  ON public.user_subscriptions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_profiles sp
      WHERE sp.id = user_subscriptions.profile_id
        AND sp.auth_user_id = auth.uid()
    )
  );

-- ==============================================================================
-- SECTION C: SUPABASE STORAGE BUCKET & RLS POLICIES (Private 'resumes' Bucket)
-- Stores user PDFs exclusively under `<auth_user_id>/<file>.pdf`.
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('resumes', 'resumes', FALSE, 5242880, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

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
