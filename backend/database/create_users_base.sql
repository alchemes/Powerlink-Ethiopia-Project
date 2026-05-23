-- Create Users base table (idempotent)
-- Creates enums, sequence, and the users table with requested columns

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'language_preference_enum') THEN
    CREATE TYPE language_preference_enum AS ENUM ('English','Amharic');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN
    CREATE TYPE user_role_enum AS ENUM ('customer','business','technician','admin','supervisor');
  END IF;
END$$;

-- ensure sequence
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relkind='S' AND relname='users_userid_seq') THEN
    CREATE SEQUENCE public.users_userid_seq;
  END IF;
END$$;

-- Create table if not exists
CREATE TABLE IF NOT EXISTS public.users (
  "userID" integer PRIMARY KEY DEFAULT nextval('public.users_userid_seq'),
  username varchar(50) NOT NULL,
  email varchar(100),
  password varchar(255),
  "phoneNumber" varchar(20),
  "languagePreference" language_preference_enum DEFAULT 'English',
  role user_role_enum DEFAULT 'customer',
  "isActive" boolean DEFAULT true,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "lastLogin" timestamp
);

-- Ensure username unique
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND tablename='users' AND indexname='idx_users_username_unique') THEN
    -- only create unique index if no duplicate usernames
    IF (SELECT COUNT(*) FROM (SELECT username FROM public.users GROUP BY username HAVING COUNT(*)>1) t) = 0 THEN
      CREATE UNIQUE INDEX idx_users_username_unique ON public.users (username);
    END IF;
  END IF;
END$$;

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_createdAt ON public.users("createdAt");

-- Final verification
SELECT table_schema, column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'users'
ORDER BY ordinal_position;
