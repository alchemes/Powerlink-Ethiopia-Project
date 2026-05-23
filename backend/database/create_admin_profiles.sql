-- Create Admin Profiles table (idempotent)
-- Run this in Supabase SQL Editor or via psql

CREATE TABLE IF NOT EXISTS public.admin_profiles (
    "profileID" serial NOT NULL,
    "userID" integer,
    "firstName" character varying(50),
    "lastName" character varying(50),
    "employeeID" character varying(50) NOT NULL,
    "language_preference" character varying(10) DEFAULT 'en',
    "canManageUsers" boolean DEFAULT TRUE,
    "canConfigureSystem" boolean DEFAULT TRUE,
    "canPostNotices" boolean DEFAULT TRUE,
    "canAssignTasks" boolean DEFAULT TRUE,
    "canValidateDocuments" boolean DEFAULT TRUE,
    "canViewReports" boolean DEFAULT TRUE,
    "dashboard_prefs" jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT admin_profiles_pkey PRIMARY KEY ("profileID"),
    CONSTRAINT fk_admin_profiles_userid FOREIGN KEY ("userID") REFERENCES public.users ("userID") ON DELETE SET NULL,
    CONSTRAINT unique_admin_employeeid UNIQUE ("employeeID")
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_admin_profiles_userid ON public.admin_profiles USING btree ("userID") TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_admin_profiles_employeeid ON public.admin_profiles USING btree ("employeeID") TABLESPACE pg_default;

DO $$
BEGIN
    RAISE NOTICE '✅ admin_profiles table ensured (idempotent migration).';
END$$;
