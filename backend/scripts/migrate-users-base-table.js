#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

const sqlSteps = [
  // Create enums if not exists
  `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'language_preference_enum') THEN CREATE TYPE language_preference_enum AS ENUM ('English','Amharic'); END IF; END$$;`,
  `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN CREATE TYPE user_role_enum AS ENUM ('customer','business','technician','admin','supervisor'); END IF; END$$;`,

  // Add columns if not exist
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "userID" INTEGER;`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS username VARCHAR(50);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS email VARCHAR(100);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password VARCHAR(255);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "phoneNumber" VARCHAR(20);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "languagePreference" language_preference_enum DEFAULT 'English';`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role user_role_enum DEFAULT 'customer';`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN DEFAULT true;`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "lastLogin" TIMESTAMP;`,

  // Populate new columns from existing ones
  `UPDATE public.users SET "userID" = id WHERE "userID" IS NULL;`,
  `UPDATE public.users SET username = COALESCE(username, (email::text)::varchar) WHERE username IS NULL;`,
  `UPDATE public.users SET email = COALESCE(email, (email::text)) WHERE email IS NULL;`,
  `UPDATE public.users SET password = COALESCE(password, password_hash) WHERE password IS NULL;`,
  `UPDATE public.users SET "phoneNumber" = COALESCE("phoneNumber", phone) WHERE "phoneNumber" IS NULL;`,
  `UPDATE public.users u SET "languagePreference" = (CASE WHEN u.language_preference ILIKE 'amharic' THEN 'Amharic' ELSE 'English' END)::language_preference_enum;`,
  `UPDATE public.users SET role = CASE WHEN role = 'special' THEN 'business' WHEN role = 'customer' THEN 'customer' ELSE role END;`,
  `UPDATE public.users SET "isActive" = COALESCE(is_active, true) WHERE "isActive" IS NULL;`,
  `UPDATE public.users SET "createdAt" = COALESCE("createdAt", created_at) WHERE "createdAt" IS NULL;`,
  // Try to set lastLogin from auth.users if present
  `UPDATE public.users u SET "lastLogin" = a.last_sign_in_at FROM auth.users a WHERE a.email = u.email AND u."lastLogin" IS NULL;`,

  // Add unique constraints/indexes
  `DO $$ BEGIN IF (SELECT COUNT(*) FROM (SELECT username FROM public.users GROUP BY username HAVING COUNT(*)>1) t) = 0 THEN CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique ON public.users (username); END IF; END$$;`,
  `DO $$ BEGIN IF (SELECT COUNT(*) FROM (SELECT email FROM public.users GROUP BY email HAVING COUNT(*)>1) t) = 0 THEN CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON public.users (email); END IF; END$$;`,

  // Set NOT NULLs where safe (skip to avoid breaking existing app)
];

(async function(){
  try {
    console.log('Starting migration: migrate users to base table schema...');
    for (const s of sqlSteps) {
      await pool.query(s);
      console.log('Executed step');
    }
    console.log('Migration finished successfully.');
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
