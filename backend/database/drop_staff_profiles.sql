-- Drop Staff Profiles table (idempotent)
-- Run this in Supabase SQL Editor or via psql

DROP TABLE IF EXISTS public.staff_profiles CASCADE;

DO $$
BEGIN
    RAISE NOTICE '🗑️ staff_profiles table dropped if it existed.';
END$$;
