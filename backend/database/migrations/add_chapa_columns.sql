-- Add missing Chapa columns to payments table
ALTER TABLE payments
ADD COLUMN IF NOT EXISTS chapa_reference VARCHAR(200),
ADD COLUMN IF NOT EXISTS response JSONB;

CREATE INDEX IF NOT EXISTS idx_payments_chapa_reference ON payments(chapa_reference);
