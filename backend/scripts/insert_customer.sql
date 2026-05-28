-- Insert new user and customer profile
-- Usage (example):
-- psql -d yourdb -v username='jdoe' -v email='jdoe@example.com' \
--   -v password='$2b$12$EXAMPLEHASH' -v phone='251912345678' -v language='English' \
--   -v firstName='John' -v lastName='Doe' -v pbNumber='PB-123' \
--   -v city='Addis Ababa' -v woreda='Bole' -v subcity='Bole01' \
--   -v housePlotNumber='42' -v nearbyLandmark='Near Mall' -f backend/scripts/insert_customer.sql
--
-- Notes:
-- 1) Hash the password before passing it in (bcrypt recommended).
-- 2) This script uses psql variables; values are single-quoted by using :'var'.
-- 3) If adding a profile for an existing user, skip the new_user block and insert directly into customer_profiles.

BEGIN;

WITH new_user AS (
  INSERT INTO public.users (username, email, password, "phoneNumber", "languagePreference", role, "isActive")
  VALUES (:'username', :'email', :'password', :'phone', :'language', 'customer', true)
  RETURNING "userID"
)
INSERT INTO public.customer_profiles ("userID", firstName, lastName, "pbNumber", city, woreda, subcity, "housePlotNumber", "nearbyLandmark")
SELECT "userID", :'firstName', :'lastName', :'pbNumber', :'city', :'woreda', :'subcity', :'housePlotNumber', :'nearbyLandmark'
FROM new_user;

COMMIT;
