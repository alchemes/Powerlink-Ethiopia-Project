-- Table 8: Document
-- Creates the Document table and supporting enum for validation status

BEGIN;

-- Enum type for validation status
DO $$BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'document_validation_status') THEN
        CREATE TYPE document_validation_status AS ENUM ('Pending','Approved','Rejected');
    END IF;
END$$;

-- Create Document table (use lowercase column names for consistency)
CREATE TABLE IF NOT EXISTS "Document" (
    documentid SERIAL PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    filetype VARCHAR(50) NOT NULL,
    filepath VARCHAR(500) NOT NULL,
    uploaddate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    requestid INT REFERENCES public."ServiceRequest"(ticketID) ON DELETE CASCADE,
    validationstatus document_validation_status DEFAULT 'Pending'
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_document_requestid ON "Document" (requestid);
CREATE INDEX IF NOT EXISTS idx_document_validationstatus ON "Document" (validationstatus);

COMMIT;

-- Notes:
-- - `documentID` is SERIAL (integer) primary key; change if you need external IDs.
-- - `requestID` references the ServiceRequest table's `ticketID`. Ensure the ServiceRequest table exists.
