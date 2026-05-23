-- Create Business Profiles table (idempotent)
-- Run this in Supabase SQL Editor or via psql

CREATE TABLE IF NOT EXISTS public.business_profiles (
    "profileID" serial NOT NULL,
    "userID" integer,
    "organizationName" character varying(100),
    "organizationType" character varying(50),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT business_profiles_pkey PRIMARY KEY ("profileID"),
    CONSTRAINT fk_business_profiles_userid FOREIGN KEY ("userID") REFERENCES public.users ("userID") ON DELETE SET NULL
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_business_profiles_userid ON public.business_profiles USING btree ("userID") TABLESPACE pg_default;

DO $$
BEGIN
    RAISE NOTICE '✅ business_profiles table ensured (idempotent migration).';
END$$;
