-- ============================================
-- Add Registration & Base Users Table Fields
-- Idempotent migration: creates enums, adds/migrates columns,
-- sets userID as PK if safe, and creates helpful indexes.
-- Run this in Supabase SQL Editor or via psql
-- ============================================

-- Ensure enum types exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'language_preference_enum') THEN
        CREATE TYPE language_preference_enum AS ENUM ('English','Amharic');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN
        CREATE TYPE user_role_enum AS ENUM ('customer','business','technician','admin','supervisor');
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS public.users (
    "userID" integer NOT NULL DEFAULT nextval('users_userid_seq'::regclass),
    username character varying(50) NOT NULL,
    email character varying(100),
    password character varying(255),
    "phoneNumber" character varying(20),
    "languagePreference" public.language_preference_enum DEFAULT 'English'::language_preference_enum,
    role public.user_role_enum DEFAULT 'customer'::user_role_enum,
    "isActive" boolean DEFAULT true,
    "createdAt" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    "lastLogin" timestamp without time zone,
    password_hash character varying(255),
    CONSTRAINT users_pkey PRIMARY KEY ("userID")
) TABLESPACE pg_default;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique ON public.users USING btree (username) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users USING btree (role) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_users_createdat ON public.users USING btree ("createdAt") TABLESPACE pg_default;

-- Add registration / base-table columns if missing
    ADD COLUMN IF NOT EXISTS "userID" INTEGER,
    ADD COLUMN IF NOT EXISTS username VARCHAR(50),
    ADD COLUMN IF NOT EXISTS email VARCHAR(100),
    ADD COLUMN IF NOT EXISTS password VARCHAR(255),
    ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255),
    ADD COLUMN IF NOT EXISTS "phoneNumber" VARCHAR(20),
    ADD COLUMN IF NOT EXISTS bp_number VARCHAR(50),
    ADD COLUMN IF NOT EXISTS city VARCHAR(100),
    ADD COLUMN IF NOT EXISTS woreda VARCHAR(100),
        ADD COLUMN IF NOT EXISTS subcity VARCHAR(100),
    ADD COLUMN IF NOT EXISTS house_plot_number VARCHAR(100),
    ADD COLUMN IF NOT EXISTS nearby_landmark VARCHAR(255),
    ADD COLUMN IF NOT EXISTS map_location JSONB,
    ADD COLUMN IF NOT EXISTS "languagePreference" language_preference_enum DEFAULT 'English',
    ADD COLUMN IF NOT EXISTS account_type VARCHAR(20) DEFAULT 'individual',
    ADD COLUMN IF NOT EXISTS organization_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS organization_type VARCHAR(100),
    ADD COLUMN IF NOT EXISTS role user_role_enum DEFAULT 'customer',
    ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN DEFAULT true,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS "lastLogin" TIMESTAMP;

-- Create indexes for new fields
CREATE INDEX IF NOT EXISTS idx_users_bp_number ON public.users(bp_number);
CREATE INDEX IF NOT EXISTS idx_users_city ON public.users(city);
CREATE INDEX IF NOT EXISTS idx_users_woreda ON public.users(woreda);
CREATE INDEX IF NOT EXISTS idx_users_account_type ON public.users(account_type);
CREATE INDEX IF NOT EXISTS idx_users_phoneNumber ON public.users("phoneNumber");
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_createdAt ON public.users("createdAt");

-- Migrate existing data into new base columns (safe, idempotent)
-- populate userID from existing id
UPDATE public.users SET "userID" = id WHERE "userID" IS NULL;

-- populate username from existing username or email local-part
UPDATE public.users SET username = COALESCE(username, split_part(email, '@', 1)) WHERE username IS NULL AND email IS NOT NULL;

-- ensure email length <= 100
UPDATE public.users SET email = LEFT(email,100) WHERE email IS NOT NULL;

-- copy password_hash into password (preserve legacy column)
UPDATE public.users SET password = password_hash WHERE password IS NULL AND password_hash IS NOT NULL;

-- phone
UPDATE public.users SET "phoneNumber" = COALESCE("phoneNumber", phone) WHERE "phoneNumber" IS NULL;

-- language preference mapping
UPDATE public.users SET "languagePreference" = (CASE WHEN language_preference ILIKE 'amharic' THEN 'Amharic' ELSE 'English' END)::language_preference_enum WHERE "languagePreference" IS NULL;

-- role normalization
UPDATE public.users SET role = CASE WHEN role ILIKE 'special' THEN 'business' WHEN role IS NULL THEN 'customer' ELSE role END::user_role_enum;

-- createdAt copy (if present)
UPDATE public.users SET "createdAt" = COALESCE("createdAt", created_at) WHERE "createdAt" IS NULL;

-- attempt to set lastLogin from auth.users if available
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='auth' AND table_name='users') THEN
        UPDATE public.users u SET "lastLogin" = a.last_sign_in_at FROM auth.users a WHERE a.email = u.email AND u."lastLogin" IS NULL;
    END IF;
END$$;

-- Ensure userID sequence exists and set default
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relkind='S' AND relname='users_userid_seq') THEN
        CREATE SEQUENCE public.users_userid_seq;
    END IF;
    PERFORM setval('public.users_userid_seq', COALESCE((SELECT MAX("userID") FROM public.users), 1), true);
    ALTER TABLE public.users ALTER COLUMN "userID" SET DEFAULT nextval('public.users_userid_seq');
END$$;

-- Make userID primary key if safe
DO $$
DECLARE
    dup_count INT;
    null_count INT;
    pkname TEXT;
BEGIN
    SELECT COUNT(*) INTO null_count FROM public.users WHERE "userID" IS NULL;
    IF null_count > 0 THEN
        RAISE NOTICE 'Skipping primary key creation: % null userID rows', null_count;
        RETURN;
    END IF;
    SELECT COUNT(*) INTO dup_count FROM (SELECT "userID" FROM public.users GROUP BY "userID" HAVING COUNT(*)>1) t;
    IF dup_count > 0 THEN
        RAISE NOTICE 'Skipping primary key creation: % duplicate userID values', dup_count;
        RETURN;
    END IF;

    -- drop existing PK if any
    SELECT conname INTO pkname FROM pg_constraint WHERE conrelid = 'public.users'::regclass AND contype='p' LIMIT 1;
    IF pkname IS NOT NULL THEN
        EXECUTE format('ALTER TABLE public.users DROP CONSTRAINT %I', pkname);
    END IF;

    EXECUTE 'ALTER TABLE public.users ADD CONSTRAINT users_pkey PRIMARY KEY ("userID")';
    RAISE NOTICE 'Primary key set on public.users(userID)';
END$$;

-- Create unique indexes if no duplicates exist
DO $$
BEGIN
    IF (SELECT COUNT(*) FROM (SELECT username FROM public.users GROUP BY username HAVING COUNT(*)>1) t) = 0 THEN
        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique ON public.users (username);
    END IF;
    IF (SELECT COUNT(*) FROM (SELECT email FROM public.users GROUP BY email HAVING COUNT(*)>1) t) = 0 THEN
        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON public.users (email);
    END IF;
END$$;

-- Final verification output
SELECT table_schema, column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'users'
ORDER BY table_schema, ordinal_position;

DO $$
BEGIN
        RAISE NOTICE '✅ Users base-table migration applied (idempotent).';
END$$;

-- Create customer_profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.customer_profiles (
    "profileID" serial NOT NULL,
    "userID" integer,
    firstname character varying(50),
    lastname character varying(50),
    "pbNumber" character varying(50),
    city character varying(100),
    woreda character varying(100),
    subcity character varying(100),
    "housePlotNumber" character varying(100),
    "nearbyLandmark" character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT customer_profiles_pkey PRIMARY KEY ("profileID"),
    CONSTRAINT fk_customer_profiles_userid FOREIGN KEY ("userID") REFERENCES public.users ("userID") ON DELETE SET NULL
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_customer_profiles_userid ON public.customer_profiles USING btree ("userID") TABLESPACE pg_default;
