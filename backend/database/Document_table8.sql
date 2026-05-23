-- Table 8: Document
-- Creates the Document table and supporting enum for validation status

BEGIN;

-- Enum type for validation status
DO $$BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'document_validation_status') THEN
        CREATE TYPE document_validation_status AS ENUM ('Pending','Approved','Rejected');
    END IF;
END$$;

-- Create Document table
CREATE TABLE IF NOT EXISTS "Document" (
    documentID SERIAL PRIMARY KEY,
    fileName VARCHAR(255) NOT NULL,
    fileType VARCHAR(50) NOT NULL,
    filePath VARCHAR(500) NOT NULL,
    uploadDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    requestID INT REFERENCES public."ServiceRequest"(ticketID) ON DELETE CASCADE,
    validationStatus document_validation_status DEFAULT 'Pending'
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_document_requestID ON "Document" (requestID);
CREATE INDEX IF NOT EXISTS idx_document_validationStatus ON "Document" (validationStatus);

COMMIT;

-- Notes:
-- - `documentID` is SERIAL (integer) primary key; change if you need external IDs.
-- - `requestID` references the ServiceRequest table's `ticketID`. Ensure the ServiceRequest table exists.
