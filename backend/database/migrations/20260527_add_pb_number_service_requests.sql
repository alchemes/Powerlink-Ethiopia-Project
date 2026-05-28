-- Migration: add pb_number to service_requests and backfill from customer_profiles when possible
BEGIN;

ALTER TABLE public.service_requests ADD COLUMN IF NOT EXISTS pb_number VARCHAR(50);

-- Backfill pb_number from customer_profiles via created_by user relationship when available
-- Note: customer_profiles stores the PB number in the column "pbNumber"
UPDATE public.service_requests sr
SET pb_number = cp."pbNumber"
FROM public.users u
JOIN public.customer_profiles cp ON cp."userID" = u."userID"
WHERE sr.created_by = u."userID" AND sr.pb_number IS NULL AND cp."pbNumber" IS NOT NULL;

COMMIT;
