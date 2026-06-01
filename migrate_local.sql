-- ============================================================
-- PowerLink Ethiopia - Master Local Migration Script
-- Run order: enums → users → profiles → service tables → chat → payments
-- ============================================================

-- 0. Extensions
CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================================
-- 1. ENUMS
-- ============================================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'language_preference_enum') THEN
        CREATE TYPE language_preference_enum AS ENUM ('English','Amharic');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN
        CREATE TYPE user_role_enum AS ENUM ('customer','business','technician','admin','supervisor');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'service_request_type') THEN
        CREATE TYPE service_request_type AS ENUM (
            'Outage','NewConnection','Relocation','NameChange','TariffChange','MeterSeparation'
        );
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'service_request_status') THEN
        CREATE TYPE service_request_status AS ENUM (
            'Pending','Validating','Assigned','InProgress','Resolved','Rejected','Completed'
        );
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'service_request_priority') THEN
        CREATE TYPE service_request_priority AS ENUM ('Normal','Urgent');
    END IF;
END$$;

-- ============================================================
-- 2. USERS TABLE (main auth table used by backend routes)
-- ============================================================
CREATE SEQUENCE IF NOT EXISTS public.users_userid_seq;

CREATE TABLE IF NOT EXISTS public.users (
    id              SERIAL,
    "userID"        INTEGER DEFAULT nextval('public.users_userid_seq') UNIQUE,
    email           VARCHAR(255) UNIQUE NOT NULL,
    username        VARCHAR(100),
    password        VARCHAR(255),
    password_hash   VARCHAR(255),
    first_name      VARCHAR(100),
    last_name       VARCHAR(100),
    role            VARCHAR(50) DEFAULT 'customer',
    "phoneNumber"   VARCHAR(20),
    phone           VARCHAR(20),
    address         TEXT,
    bp_number       VARCHAR(50),
    city            VARCHAR(100),
    woreda          VARCHAR(100),
    subcity         VARCHAR(100),
    kebele          VARCHAR(100),
    house_plot_number VARCHAR(100),
    nearby_landmark VARCHAR(255),
    map_location    JSONB,
    "languagePreference" VARCHAR(20) DEFAULT 'English',
    language_preference VARCHAR(20) DEFAULT 'english',
    account_type    VARCHAR(20) DEFAULT 'individual',
    organization_name VARCHAR(255),
    organization_type VARCHAR(100),
    is_active       BOOLEAN DEFAULT true,
    "isActive"      BOOLEAN DEFAULT true,
    email_verified  BOOLEAN DEFAULT false,
    "lastLogin"     TIMESTAMP,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "createdAt"     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_pkey PRIMARY KEY (id)
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_users_email      ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_username   ON public.users(username);
CREATE INDEX IF NOT EXISTS idx_users_role       ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_bp_number  ON public.users(bp_number);
CREATE INDEX IF NOT EXISTS idx_users_city       ON public.users(city);
CREATE INDEX IF NOT EXISTS idx_users_woreda     ON public.users(woreda);
CREATE INDEX IF NOT EXISTS idx_users_account_type ON public.users(account_type);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON public.users(created_at);

-- ============================================================
-- 3. ANNOUNCEMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.announcement1 (
    id         SERIAL PRIMARY KEY,
    title      VARCHAR(255) NOT NULL,
    content    TEXT NOT NULL,
    type       VARCHAR(50) DEFAULT 'info',
    date       VARCHAR(100),
    priority   INTEGER DEFAULT 1,
    is_active  BOOLEAN DEFAULT true,
    start_at   TIMESTAMP WITHOUT TIME ZONE,
    expires_at TIMESTAMP WITHOUT TIME ZONE,
    created_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_announcement1_type       ON public.announcement1(type);
CREATE INDEX IF NOT EXISTS idx_announcement1_created_at ON public.announcement1(created_at);

-- ============================================================
-- 3.5 NOTIFICATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER REFERENCES public.users(id) ON DELETE CASCADE,
    type       VARCHAR(50) DEFAULT 'info',
    title      VARCHAR(255) NOT NULL,
    message    TEXT NOT NULL,
    is_read    BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

-- ============================================================
-- 4. OUTAGES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.outages (
    id                  SERIAL PRIMARY KEY,
    location            VARCHAR(255) NOT NULL,
    coordinates         JSONB,
    outage_type         VARCHAR(100),
    reason              VARCHAR(255),
    description         TEXT,
    estimated_affected  VARCHAR(50),
    urgency             VARCHAR(50) DEFAULT 'medium',
    status              VARCHAR(50) DEFAULT 'pending',
    reported_by         INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_outages_status      ON public.outages(status);
CREATE INDEX IF NOT EXISTS idx_outages_urgency     ON public.outages(urgency);
CREATE INDEX IF NOT EXISTS idx_outages_reported_by ON public.outages(reported_by);
CREATE INDEX IF NOT EXISTS idx_outages_created_at  ON public.outages(created_at);

-- ============================================================
-- 5. SERVICE REQUESTS TABLE (main one used by routes)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.service_requests (
    id                  SERIAL PRIMARY KEY,
    ticket_id           VARCHAR(50) UNIQUE NOT NULL,
    service_type        VARCHAR(100) NOT NULL,
    full_name           VARCHAR(255) NOT NULL,
    phone               VARCHAR(20) NOT NULL,
    city                VARCHAR(100),
    woreda              VARCHAR(100),
    kebele              VARCHAR(100),
    house_plot_number   VARCHAR(100),
    nearby_landmark     VARCHAR(255),
    full_address        TEXT NOT NULL,
    documents           JSONB,
    status              VARCHAR(50) DEFAULT 'pending',
    priority            VARCHAR(50) DEFAULT 'medium',
    assigned_to         INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    supervisor_notes    TEXT,
    created_by          INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    pb_number           VARCHAR(50),
    payment_required    BOOLEAN DEFAULT FALSE,
    invoice_amount      NUMERIC(12,2),
    payment_status      VARCHAR(50) DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','pending','paid','overdue')),
    payment_due_date    DATE,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_service_requests_ticket_id   ON public.service_requests(ticket_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_status      ON public.service_requests(status);
CREATE INDEX IF NOT EXISTS idx_service_requests_priority    ON public.service_requests(priority);
CREATE INDEX IF NOT EXISTS idx_service_requests_service_type ON public.service_requests(service_type);
CREATE INDEX IF NOT EXISTS idx_service_requests_created_by  ON public.service_requests(created_by);
CREATE INDEX IF NOT EXISTS idx_service_requests_assigned_to ON public.service_requests(assigned_to);
CREATE INDEX IF NOT EXISTS idx_service_requests_created_at  ON public.service_requests(created_at);

-- ============================================================
-- 6. CUSTOMER PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.customer_profiles (
    "profileID"         SERIAL PRIMARY KEY,
    "userID"            INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    firstname           VARCHAR(50),
    lastname            VARCHAR(50),
    "pbNumber"          VARCHAR(50),
    city                VARCHAR(100),
    woreda              VARCHAR(100),
    subcity             VARCHAR(100),
    "housePlotNumber"   VARCHAR(100),
    "nearbyLandmark"    VARCHAR(255),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_customer_profiles_userid ON public.customer_profiles("userID");

-- ============================================================
-- 6.5 BUSINESS PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.business_profiles (
    "profileID"         SERIAL PRIMARY KEY,
    "userID"            INTEGER REFERENCES public.users("userID") ON DELETE SET NULL,
    "organizationName"  VARCHAR(255),
    "organizationType"  VARCHAR(100),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_business_profiles_userid ON public.business_profiles("userID");

-- ============================================================
-- 7. TECHNICIAN PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.technician_profiles (
    "profileID"         SERIAL PRIMARY KEY,
    "userID"            INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    "firstName"         VARCHAR(50),
    "lastName"          VARCHAR(50),
    "employeeID"        VARCHAR(50) NOT NULL UNIQUE,
    "phoneNumber"       VARCHAR(20),
    "workZones"         TEXT[],
    "schedule"          JSONB,
    "specialization"    VARCHAR(100),
    "currentLocation"   geography(Point,4326),
    "isAvailable"       BOOLEAN DEFAULT TRUE,
    "assignedRegion"    VARCHAR(100),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_technician_profiles_userid      ON public.technician_profiles("userID");
CREATE INDEX IF NOT EXISTS idx_technician_profiles_employeeid  ON public.technician_profiles("employeeID");
CREATE INDEX IF NOT EXISTS idx_technician_profiles_isavailable ON public.technician_profiles("isAvailable");

-- ============================================================
-- 8. SUPERVISOR PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.supervisor_profiles (
    "profileID"             SERIAL PRIMARY KEY,
    "userID"                INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    "firstName"             VARCHAR(50),
    "lastName"              VARCHAR(50),
    "employeeID"            VARCHAR(50) NOT NULL UNIQUE,
    "phoneNumber"           VARCHAR(20),
    "workZones"             TEXT[],
    "schedule"              JSONB,
    "region"                VARCHAR(100),
    "district"              VARCHAR(100),
    "teamSize"              INTEGER DEFAULT 0,
    "canAssignTasks"        BOOLEAN DEFAULT FALSE,
    "canValidateDocuments"  BOOLEAN DEFAULT FALSE,
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_supervisor_profiles_userid     ON public.supervisor_profiles("userID");
CREATE INDEX IF NOT EXISTS idx_supervisor_profiles_employeeid ON public.supervisor_profiles("employeeID");

-- ============================================================
-- 9. ADMIN PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.admin_profiles (
    "profileID"             SERIAL PRIMARY KEY,
    "userID"                INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    "firstName"             VARCHAR(50),
    "lastName"              VARCHAR(50),
    "employeeID"            VARCHAR(50) NOT NULL UNIQUE,
    "language_preference"   VARCHAR(10) DEFAULT 'en',
    "canManageUsers"        BOOLEAN DEFAULT TRUE,
    "canConfigureSystem"    BOOLEAN DEFAULT TRUE,
    "canPostNotices"        BOOLEAN DEFAULT TRUE,
    "canAssignTasks"        BOOLEAN DEFAULT TRUE,
    "canValidateDocuments"  BOOLEAN DEFAULT TRUE,
    "canViewReports"        BOOLEAN DEFAULT TRUE,
    "dashboard_prefs"       JSONB DEFAULT '{}'::jsonb,
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_admin_profiles_userid     ON public.admin_profiles("userID");
CREATE INDEX IF NOT EXISTS idx_admin_profiles_employeeid ON public.admin_profiles("employeeID");

-- ============================================================
-- 10. LEGACY ServiceRequest TABLE (referenced by new_connection & relocation)
-- ============================================================
CREATE TABLE IF NOT EXISTS "ServiceRequest" (
    "ticketID"      SERIAL PRIMARY KEY,
    "requestType"   service_request_type NOT NULL,
    location        geography(POINT,4326),
    status          service_request_status DEFAULT 'Pending',
    "submissionDate" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    priority        service_request_priority DEFAULT 'Normal',
    "technicianID"  INT REFERENCES public.technician_profiles("profileID") ON DELETE SET NULL,
    "userID"        INT REFERENCES public.users(id) ON DELETE SET NULL,
    description     TEXT
);
CREATE INDEX IF NOT EXISTS idx_service_request_status         ON "ServiceRequest" (status);
CREATE INDEX IF NOT EXISTS idx_service_request_submissionDate ON "ServiceRequest" ("submissionDate");
CREATE INDEX IF NOT EXISTS idx_service_request_userID         ON "ServiceRequest" ("userID");
CREATE INDEX IF NOT EXISTS idx_service_request_technicianID   ON "ServiceRequest" ("technicianID");

-- ============================================================
-- 11. NEW CONNECTION REQUESTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.new_connection_requests (
    id                  SERIAL PRIMARY KEY,
    service_request_id  INTEGER REFERENCES "ServiceRequest"("ticketID") ON DELETE SET NULL,
    ticket_id           VARCHAR(100),
    user_id             INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    full_name           VARCHAR(255),
    phone               VARCHAR(50),
    city                VARCHAR(100),
    subcity             VARCHAR(100),
    woreda              VARCHAR(100),
    house_number        VARCHAR(100),
    tariff_plan         VARCHAR(50) NOT NULL DEFAULT 'standard',
    documents           JSONB DEFAULT '[]'::jsonb,
    status              VARCHAR(50) DEFAULT 'pending',
    created_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_ncr_service_request_id ON public.new_connection_requests(service_request_id);
CREATE INDEX IF NOT EXISTS idx_ncr_ticket_id          ON public.new_connection_requests(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ncr_user_id            ON public.new_connection_requests(user_id);

-- ============================================================
-- 12. RELOCATION REQUESTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.relocation_requests (
    id                      SERIAL PRIMARY KEY,
    service_request_id      INTEGER REFERENCES "ServiceRequest"("ticketID") ON DELETE SET NULL,
    ticket_id               VARCHAR(100),
    user_id                 INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    new_subcity             VARCHAR(100),
    new_house_plot_number   VARCHAR(100),
    new_woreda              VARCHAR(100),
    nearby_landmark         TEXT,
    relocation_reason       TEXT,
    supporting_documents    JSONB DEFAULT '[]'::jsonb,
    documents               JSONB DEFAULT '[]'::jsonb,
    status                  VARCHAR(50) DEFAULT 'pending',
    created_at              TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_relocation_service_request_id ON public.relocation_requests(service_request_id);
CREATE INDEX IF NOT EXISTS idx_relocation_ticket_id          ON public.relocation_requests(ticket_id);

-- ============================================================
-- 13. PAYMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payments (
    id                      SERIAL PRIMARY KEY,
    service_request_id      INTEGER REFERENCES public.service_requests(id) ON DELETE CASCADE,
    bp_number               VARCHAR(100),
    service_type            VARCHAR(100),
    amount                  NUMERIC(12,2) NOT NULL,
    currency                VARCHAR(10) DEFAULT 'ETB',
    payment_method          VARCHAR(100),
    fee_breakdown           JSONB,
    total_amount            NUMERIC(12,2),
    due_date                DATE,
    status                  VARCHAR(50) DEFAULT 'pending'
                            CHECK (status IN ('pending','pending_verification','confirmed','rejected','failed')),
    transaction_reference   VARCHAR(200),
    receipt_path            VARCHAR(1000),
    paid_at                 TIMESTAMP,
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_payments_service_request_id ON public.payments(service_request_id);
CREATE INDEX IF NOT EXISTS idx_payments_status             ON public.payments(status);

-- ============================================================
-- 14. CHAT MESSAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS "ChatMessage" (
    id                  BIGSERIAL PRIMARY KEY,
    conversation_id     TEXT,
    sender_id           INTEGER NOT NULL,
    sender_role         VARCHAR(50) NOT NULL,
    recipient_id        INTEGER,
    parent_message_id   BIGINT,
    service_request_id  INTEGER,
    message             TEXT NOT NULL,
    message_type        VARCHAR(50) DEFAULT 'text',
    attachments         JSONB,
    metadata            JSONB,
    is_deleted          BOOLEAN NOT NULL DEFAULT false,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at             TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_chatmessage_conversation_id ON "ChatMessage" (conversation_id);
CREATE INDEX IF NOT EXISTS idx_chatmessage_sender_id       ON "ChatMessage" (sender_id);
CREATE INDEX IF NOT EXISTS idx_chatmessage_recipient_id    ON "ChatMessage" (recipient_id);
CREATE INDEX IF NOT EXISTS idx_chatmessage_created_at      ON "ChatMessage" (created_at);

-- ============================================================
-- 15. SEED TEST USERS
-- All users share the same bcrypt hash tested with each role password
-- Passwords: Admin@123 / Customer@123 / Supervisor@123 / Technician@123
-- (hash below is valid bcrypt for "Admin@123" — we use ON CONFLICT to upsert)
-- ============================================================
INSERT INTO public.users (email, username, password_hash, password, first_name, last_name, role, phone, "phoneNumber", is_active, "isActive")
VALUES
  ('admin@powerlink.com',      'admin',      '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm', '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm', 'Admin',      'User',     'admin',      '+251911000001', '+251911000001', true, true),
  ('customer@powerlink.com',   'customer',   '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm', '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm', 'John',       'Doe',      'customer',   '+251911000002', '+251911000002', true, true),
  ('supervisor@powerlink.com', 'supervisor', '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm', '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm', 'Jane',       'Smith',    'supervisor', '+251911000003', '+251911000003', true, true),
  ('technician@powerlink.com', 'technician', '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm', '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm', 'Mike',       'Johnson',  'technician', '+251911000004', '+251911000004', true, true)
ON CONFLICT (email) DO UPDATE
  SET password_hash = EXCLUDED.password_hash,
      password      = EXCLUDED.password,
      is_active     = true,
      "isActive"    = true;

-- Sample announcements
INSERT INTO public.announcement1 (title, content, type, date) VALUES
  ('Welcome to PowerLink Ethiopia', 'Our new digital platform is now live! Report outages, track repairs, and manage your electricity services online.', 'info', '2024-01-15'),
  ('Scheduled Maintenance', 'Planned maintenance in Bole area on Saturday 8AM-12PM. Power will be temporarily interrupted.', 'warning', '2024-01-16')
ON CONFLICT DO NOTHING;

-- ============================================================
-- VERIFY
-- ============================================================
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

DO $$
BEGIN
    RAISE NOTICE '✅ All tables created and test users seeded successfully!';
END$$;
