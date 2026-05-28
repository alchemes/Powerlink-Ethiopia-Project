-- Add payment-related fields to service_requests
ALTER TABLE service_requests
  ADD COLUMN payment_required BOOLEAN DEFAULT FALSE,
  ADD COLUMN invoice_amount NUMERIC(12,2),
  ADD COLUMN payment_status VARCHAR(50) DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','pending','paid','overdue')),
  ADD COLUMN payment_due_date DATE;
