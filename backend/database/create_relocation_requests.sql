-- Create relocation_requests table per requested schema
BEGIN;

CREATE TABLE IF NOT EXISTS public.relocation_requests (
  id serial not null,
  service_request_id integer null,
  ticket_id character varying(100) null,
  user_id integer null,
  new_subcity character varying(100) null,
  new_house_plot_number character varying(100) null,
  new_woreda character varying(100) null,
  nearby_landmark text null,
  relocation_reason text null,
  supporting_documents jsonb null default '[]'::jsonb,
  documents jsonb null default '[]'::jsonb,
  status character varying(50) null default 'pending'::character varying,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint relocation_requests_pkey primary key (id),
  constraint fk_relocation_legacy_sr foreign KEY (service_request_id) references "ServiceRequest" (ticketid) on delete set null,
  constraint relocation_requests_user_id_fkey foreign KEY (user_id) references users ("userID") on delete set null
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_relocation_service_request_id on public.relocation_requests using btree (service_request_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_relocation_ticket_id on public.relocation_requests using btree (ticket_id) TABLESPACE pg_default;

-- Trigger function and trigger
CREATE OR REPLACE FUNCTION update_relocation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_relocation_updated_at ON public.relocation_requests;
CREATE TRIGGER trigger_update_relocation_updated_at BEFORE
UPDATE ON relocation_requests FOR EACH ROW
EXECUTE FUNCTION update_relocation_updated_at();

COMMIT;
