-- Create CustomerProfiles table (for residential customers)
-- Idempotent: creates table and columns if missing, adds FK to public.users(userID)

CREATE TABLE IF NOT EXISTS public.customer_profiles (
  "profileID" SERIAL PRIMARY KEY,
  "userID" INTEGER,
  firstName VARCHAR(50),
  lastName VARCHAR(50),
  "pbNumber" VARCHAR(50),
  city VARCHAR(100),
  woreda VARCHAR(100),
  subcity VARCHAR(100),
  "housePlotNumber" VARCHAR(100),
  "nearbyLandmark" VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ensure columns exist if table was created earlier with different shape
ALTER TABLE public.customer_profiles
  ADD COLUMN IF NOT EXISTS "userID" INTEGER,
  ADD COLUMN IF NOT EXISTS firstName VARCHAR(50),
  ADD COLUMN IF NOT EXISTS lastName VARCHAR(50),
  ADD COLUMN IF NOT EXISTS "pbNumber" VARCHAR(50),
  ADD COLUMN IF NOT EXISTS city VARCHAR(100),
  ADD COLUMN IF NOT EXISTS woreda VARCHAR(100),
  ADD COLUMN IF NOT EXISTS subcity VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "housePlotNumber" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "nearbyLandmark" VARCHAR(255);

-- Add FK constraint to public.users("userID") if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    WHERE t.relname = 'customer_profiles' AND c.contype = 'f') THEN
    ALTER TABLE public.customer_profiles
      ADD CONSTRAINT fk_customer_profiles_userid FOREIGN KEY ("userID") REFERENCES public.users("userID") ON DELETE SET NULL;
  END IF;
END$$;

-- Index for userID for faster lookups
CREATE INDEX IF NOT EXISTS idx_customer_profiles_userid ON public.customer_profiles("userID");

-- Return schema for verification
SELECT table_schema, column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'customer_profiles'
ORDER BY ordinal_position;
