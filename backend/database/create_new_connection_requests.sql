-- Create new_connection_requests table with relations to ServiceRequest (legacy or new)
BEGIN;

CREATE TABLE IF NOT EXISTS public.new_connection_requests (
    id SERIAL PRIMARY KEY,
    service_request_id INTEGER, -- references legacy "ServiceRequest".ticketID (integer)
    ticket_id VARCHAR(100),
    user_id INTEGER REFERENCES public.users("userID") ON DELETE SET NULL,
    full_name VARCHAR(255),
    phone VARCHAR(50),
    city VARCHAR(100),
    subcity VARCHAR(100),
    woreda VARCHAR(100),
    house_number VARCHAR(100),
    tariff_plan VARCHAR(50) NOT NULL,
    documents JSONB DEFAULT '[]'::jsonb,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ncr_service_request_id ON public.new_connection_requests(service_request_id);
CREATE INDEX IF NOT EXISTS idx_ncr_ticket_id ON public.new_connection_requests(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ncr_user_id ON public.new_connection_requests(user_id);

-- Create a foreign key to the legacy "ServiceRequest" table only
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM to_regclass('public."ServiceRequest"')) THEN
        BEGIN
            ALTER TABLE public.new_connection_requests
            ADD CONSTRAINT fk_ncr_legacy_sr FOREIGN KEY (service_request_id) REFERENCES public."ServiceRequest"(ticketID) ON DELETE SET NULL;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
    ELSE
        RAISE NOTICE 'Legacy table "ServiceRequest" not found; foreign key constraint not created.';
    END IF;
END$$;

-- Trigger function to keep updated_at current
CREATE OR REPLACE FUNCTION update_new_connection_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_new_connection_updated_at ON public.new_connection_requests;
CREATE TRIGGER trigger_update_new_connection_updated_at
BEFORE UPDATE ON public.new_connection_requests
FOR EACH ROW EXECUTE FUNCTION update_new_connection_updated_at();

COMMIT;
