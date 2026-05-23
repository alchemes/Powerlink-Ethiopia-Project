-- Create Staff Profiles table (idempotent)
-- Run this in Supabase SQL Editor or via psql

CREATE TABLE IF NOT EXISTS public.staff_profiles (
    "profileID" serial NOT NULL,
    "userID" integer,
    "firstName" character varying(50),
    "lastName" character varying(50),
    "employeeID" character varying(50),
    "specialization" character varying(100),
    "region" character varying(100),
    "location" geography(Point,4326),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT staff_profiles_pkey PRIMARY KEY ("profileID"),
    CONSTRAINT fk_staff_profiles_userid FOREIGN KEY ("userID") REFERENCES public.users ("userID") ON DELETE SET NULL
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_staff_profiles_userid ON public.staff_profiles USING btree ("userID") TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_staff_profiles_employeeid ON public.staff_profiles USING btree ("employeeID") TABLESPACE pg_default;

DO $$
BEGIN
    RAISE NOTICE '✅ staff_profiles table ensured (idempotent migration).';
END$$;
