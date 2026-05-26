-- Create Supervisor Profiles table (idempotent)
-- Run this in Supabase SQL Editor or via psql

CREATE TABLE IF NOT EXISTS public.supervisor_profiles (
    "profileID" serial NOT NULL,
    "userID" integer,
    "firstName" character varying(50),
    "lastName" character varying(50),
    "employeeID" character varying(50) NOT NULL,
    "phoneNumber" character varying(20),
    "workZones" text[],
    "schedule" jsonb,
    "region" character varying(100),
    "district" character varying(100),
    "teamSize" integer DEFAULT 0,
    "canAssignTasks" boolean DEFAULT FALSE,
    "canValidateDocuments" boolean DEFAULT FALSE,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT supervisor_profiles_pkey PRIMARY KEY ("profileID"),
    CONSTRAINT fk_supervisor_profiles_userid FOREIGN KEY ("userID") REFERENCES public.users ("userID") ON DELETE SET NULL,
    CONSTRAINT unique_supervisor_employeeid UNIQUE ("employeeID")
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_supervisor_profiles_userid ON public.supervisor_profiles USING btree ("userID") TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_supervisor_profiles_employeeid ON public.supervisor_profiles USING btree ("employeeID") TABLESPACE pg_default;

-- Ensure new columns exist for existing deployments
ALTER TABLE public.supervisor_profiles ADD COLUMN IF NOT EXISTS "phoneNumber" character varying(20);
ALTER TABLE public.supervisor_profiles ADD COLUMN IF NOT EXISTS "workZones" text[];
ALTER TABLE public.supervisor_profiles ADD COLUMN IF NOT EXISTS "schedule" jsonb;

DO $$
BEGIN
    RAISE NOTICE '✅ supervisor_profiles table ensured (idempotent migration).';
END$$;
