-- Table 6: ServiceRequest
-- Creates enums and the ServiceRequest table with a PostGIS geography point
-- Requires: PostGIS extension and existing `Technician(technicianID)` and `"User"(userID)` tables

BEGIN;

-- Enable PostGIS if not already enabled
CREATE EXTENSION IF NOT EXISTS postgis;

-- Enum types
DO $$BEGIN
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

-- Create table
CREATE TABLE IF NOT EXISTS "ServiceRequest" (
    ticketID SERIAL PRIMARY KEY,
    requestType service_request_type NOT NULL,
    location geography(POINT,4326) NOT NULL,
    status service_request_status DEFAULT 'Pending',
    submissionDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    priority service_request_priority DEFAULT 'Normal',
    -- Reference existing tables: technician_profiles.profileID and users.userID
    technicianID INT REFERENCES public.technician_profiles("profileID") ON DELETE SET NULL,
    userID INT REFERENCES public.users("userID") ON DELETE SET NULL,
    description TEXT NULL
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_service_request_status ON "ServiceRequest" (status);
CREATE INDEX IF NOT EXISTS idx_service_request_submissionDate ON "ServiceRequest" (submissionDate);
CREATE INDEX IF NOT EXISTS idx_service_request_userID ON "ServiceRequest" (userID);
CREATE INDEX IF NOT EXISTS idx_service_request_technicianID ON "ServiceRequest" (technicianID);
-- Spatial index for location
CREATE INDEX IF NOT EXISTS idx_service_request_location ON "ServiceRequest" USING GIST (location);

COMMIT;

-- Notes:
-- - `ticketID` is a SERIAL (integer) primary key; change to plain INT if you will manage IDs externally.
-- - The `location` column uses geography(POINT,4326) (PostGIS). Ensure PostGIS is installed on your DB server.
-- - This file assumes tables named exactly "Technician" and "User" exist with the specified PK columns.
