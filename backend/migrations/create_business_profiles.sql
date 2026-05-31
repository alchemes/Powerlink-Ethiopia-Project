CREATE TABLE IF NOT EXISTS public.business_profiles (
    "profileID" SERIAL PRIMARY KEY,
    "userID" INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    "organizationName" VARCHAR(255),
    "organizationType" VARCHAR(100),
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_business_profiles_userid ON public.business_profiles("userID");
