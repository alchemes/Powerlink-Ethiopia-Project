-- Create Technician Profiles table (idempotent)
-- Run this in Supabase SQL Editor or via psql
-- Ensure PostGIS is available for geography/geometry types
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS public.technician_profiles (
    "profileID" serial NOT NULL,
    "userID" integer,
    "firstName" character varying(50),
    "lastName" character varying(50),
    "employeeID" character varying(50) NOT NULL,
    "phoneNumber" character varying(20),
    "workZones" text[],
    "schedule" jsonb,
    "specialization" character varying(100),
    "currentLocation" geography(Point,4326),
    "isAvailable" boolean DEFAULT TRUE,
    "assignedRegion" character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT technician_profiles_pkey PRIMARY KEY ("profileID"),
    CONSTRAINT fk_technician_profiles_userid FOREIGN KEY ("userID") REFERENCES public.users ("userID") ON DELETE SET NULL,
    CONSTRAINT unique_technician_employeeid UNIQUE ("employeeID")
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_technician_profiles_userid ON public.technician_profiles USING btree ("userID") TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_technician_profiles_employeeid ON public.technician_profiles USING btree ("employeeID") TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_technician_profiles_isavailable ON public.technician_profiles USING btree ("isAvailable") TABLESPACE pg_default;

-- Ensure new columns exist for existing deployments
ALTER TABLE public.technician_profiles ADD COLUMN IF NOT EXISTS "phoneNumber" character varying(20);
ALTER TABLE public.technician_profiles ADD COLUMN IF NOT EXISTS "workZones" text[];
ALTER TABLE public.technician_profiles ADD COLUMN IF NOT EXISTS "schedule" jsonb;

DO $$
BEGIN
    RAISE NOTICE '✅ technician_profiles table ensured (idempotent migration).';
END$$;
